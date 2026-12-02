package com.contactcenter.contactcenterkb.service;

import com.contactcenter.contactcenterkb.dto.SearchResultResponse;
import com.contactcenter.contactcenterkb.entity.TreeNode;
import com.contactcenter.contactcenterkb.repository.TreeNodeRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class SearchService {

    private final TreeNodeRepository treeNodeRepository;

    private static final Set<String> STOP_WORDS = Set.of(
            "the", "a", "an", "is", "are", "was", "were", "i", "my", "me", "you", "your",
            "to", "for", "of", "on", "in", "and", "or", "with", "want", "need", "please",
            "can", "could", "would", "should", "this", "that", "it", "at", "by", "from",
            "be", "been", "being", "have", "has", "had", "do", "does", "did", "will", "just"
    );

    @Transactional(readOnly = true)
    public List<SearchResultResponse> search(String query, String type, Boolean publishedOnly, Integer limit) {
        if (query == null || query.isBlank()) {
            return List.of();
        }

        String raw = query.trim().toLowerCase();
        Set<String> queryWords = tokenize(raw);
        if (queryWords.isEmpty()) {
            // still try phrase match on raw
            queryWords = new HashSet<>();
        }

        int max = (limit != null && limit > 0 && limit <= 50) ? limit : 20;
        List<TreeNode> allNodes = treeNodeRepository.findAll();
        List<SearchResultResponse> results = new ArrayList<>();

        for (TreeNode node : allNodes) {
            try {
                if (node.getTree() == null) continue;

                boolean published = Boolean.TRUE.equals(node.getTree().getIsPublished());
                if (Boolean.TRUE.equals(publishedOnly) && !published) continue;

                String nodeType = node.getNodeType() != null ? node.getNodeType().name() : "";
                if (type != null && !type.isBlank() && !"ALL".equalsIgnoreCase(type)) {
                    if (!nodeType.equalsIgnoreCase(type)) continue;
                }

                String text = "";
                if (node.getNodeType() == TreeNode.NodeType.QUESTION) {
                    text = node.getQuestionText() != null ? node.getQuestionText() : "";
                } else {
                    text = node.getResolutionText() != null ? node.getResolutionText() : "";
                }
                if (text.isBlank()) continue;

                String lower = text.toLowerCase();
                Set<String> nodeWords = tokenize(lower);

                ScoreDetail detail = score(raw, queryWords, lower, nodeWords);
                if (detail.score <= 0) continue;

                // boost published trees slightly
                if (published) detail.score = Math.min(1.0, detail.score + 0.05);

                String categoryName = null;
                try {
                    if (node.getTree().getCategory() != null) {
                        categoryName = node.getTree().getCategory().getName();
                    }
                } catch (Exception ignored) {}

                results.add(new SearchResultResponse(
                        node.getId(),
                        node.getTree().getId(),
                        node.getTree().getName(),
                        categoryName,
                        published,
                        nodeType,
                        text,
                        round(detail.score),
                        detail.matched,
                        makeSnippet(text, detail.matched)
                ));
            } catch (Exception e) {
                // skip broken nodes
            }
        }

        results.sort((a, b) -> Double.compare(b.getRelevanceScore(), a.getRelevanceScore()));
        return results.size() > max ? results.subList(0, max) : results;
    }

    /** Back-compat for old controller call */
    public List<SearchResultResponse> search(String query) {
        return search(query, null, null, 20);
    }

    private static class ScoreDetail {
        double score;
        List<String> matched = new ArrayList<>();
    }

    private ScoreDetail score(String rawQuery, Set<String> queryWords, String lowerText, Set<String> nodeWords) {
        ScoreDetail d = new ScoreDetail();
        if (queryWords.isEmpty() && (rawQuery == null || rawQuery.isBlank())) {
            d.score = 0;
            return d;
        }

        // 1) Full phrase contained
        if (rawQuery.length() >= 3 && lowerText.contains(rawQuery)) {
            d.score += 0.55;
            d.matched.add(rawQuery);
        }

        // 2) Token overlap (Jaccard-ish toward query coverage)
        if (!queryWords.isEmpty()) {
            long hits = 0;
            for (String qw : queryWords) {
                boolean hit = nodeWords.contains(qw);
                if (!hit) {
                    // prefix / contains soft match
                    hit = nodeWords.stream().anyMatch(nw -> nw.startsWith(qw) || qw.startsWith(nw) || nw.contains(qw));
                }
                if (hit) {
                    hits++;
                    if (!d.matched.contains(qw)) d.matched.add(qw);
                }
            }
            double coverage = (double) hits / queryWords.size();
            d.score += coverage * 0.45;
        }

        // 3) Extra weight if many matches
        if (d.matched.size() >= 2) d.score += 0.08;
        if (d.matched.size() >= 3) d.score += 0.05;

        d.score = Math.min(1.0, d.score);
        return d;
    }

    private String makeSnippet(String text, List<String> matched) {
        if (text == null) return "";
        if (text.length() <= 160) return text;
        String lower = text.toLowerCase();
        int idx = -1;
        for (String m : matched) {
            int i = lower.indexOf(m.toLowerCase());
            if (i >= 0) { idx = i; break; }
        }
        if (idx < 0) return text.substring(0, 157) + "...";
        int start = Math.max(0, idx - 40);
        int end = Math.min(text.length(), idx + 100);
        String s = text.substring(start, end);
        if (start > 0) s = "…" + s;
        if (end < text.length()) s = s + "…";
        return s;
    }

    private Set<String> tokenize(String text) {
        if (text == null || text.isBlank()) return new HashSet<>();
        return Arrays.stream(text.toLowerCase().replaceAll("[^a-z0-9\\s]", " ").split("\\s+"))
                .filter(w -> !w.isBlank() && w.length() > 1 && !STOP_WORDS.contains(w))
                .collect(Collectors.toSet());
    }

    private double round(double v) {
        return Math.round(v * 1000.0) / 1000.0;
    }
}