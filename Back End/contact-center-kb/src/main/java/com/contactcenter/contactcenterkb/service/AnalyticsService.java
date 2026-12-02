package com.contactcenter.contactcenterkb.service;

import com.contactcenter.contactcenterkb.dto.*;
import com.contactcenter.contactcenterkb.entity.Session;
import com.contactcenter.contactcenterkb.entity.SessionPath;
import com.contactcenter.contactcenterkb.entity.Tree;
import com.contactcenter.contactcenterkb.entity.TreeNode;
import com.contactcenter.contactcenterkb.repository.SessionPathRepository;
import com.contactcenter.contactcenterkb.repository.SessionRepository;
import com.contactcenter.contactcenterkb.repository.TreeNodeRepository;
import com.contactcenter.contactcenterkb.repository.TreeRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class AnalyticsService {

    private final SessionRepository sessionRepository;
    private final SessionPathRepository sessionPathRepository;
    private final TreeRepository treeRepository;
    private final TreeNodeRepository treeNodeRepository;

    private boolean isResolved(Session s) {
        if (s.getOutcome() != null) return "RESOLVED".equalsIgnoreCase(s.getOutcome());
        return Boolean.TRUE.equals(s.getResolved());
    }

    private boolean isEscalated(Session s) {
        if (s.getOutcome() != null) return "ESCALATED".equalsIgnoreCase(s.getOutcome());
        return Boolean.TRUE.equals(s.getEscalated());
    }

    private boolean isTransfer(Session s) {
        return s.getOutcome() != null && "TRANSFER".equalsIgnoreCase(s.getOutcome());
    }

    private boolean isIncomplete(Session s) {
        return s.getOutcome() != null && "INCOMPLETE".equalsIgnoreCase(s.getOutcome());
    }

    private boolean isOpen(Session s) {
        if (s.getOutcome() != null) return "OPEN".equalsIgnoreCase(s.getOutcome());
        return !Boolean.TRUE.equals(s.getResolved()) && !Boolean.TRUE.equals(s.getEscalated()) && s.getEndedAt() == null;
    }

    private List<Session> filterByDays(List<Session> sessions, Integer days) {
        if (days == null || days <= 0) return sessions;
        LocalDateTime from = LocalDateTime.now().minusDays(days);
        return sessions.stream()
                .filter(s -> s.getStartedAt() != null && !s.getStartedAt().isBefore(from))
                .collect(Collectors.toList());
    }

    private double avgSeconds(List<Session> sessions) {
        return sessions.stream()
                .filter(s -> isResolved(s) && s.getStartedAt() != null && s.getEndedAt() != null)
                .mapToLong(s -> Duration.between(s.getStartedAt(), s.getEndedAt()).getSeconds())
                .average()
                .orElse(0.0);
    }

    private double medianSeconds(List<Session> sessions) {
        List<Long> times = sessions.stream()
                .filter(s -> isResolved(s) && s.getStartedAt() != null && s.getEndedAt() != null)
                .map(s -> Duration.between(s.getStartedAt(), s.getEndedAt()).getSeconds())
                .sorted()
                .collect(Collectors.toList());
        if (times.isEmpty()) return 0.0;
        int mid = times.size() / 2;
        if (times.size() % 2 == 0) {
            return (times.get(mid - 1) + times.get(mid)) / 2.0;
        }
        return times.get(mid);
    }

    private Map<String, Long> byChannel(List<Session> sessions) {
        Map<String, Long> map = new LinkedHashMap<>();
        for (Session s : sessions) {
            String c = s.getChannel() != null ? s.getChannel() : "UNKNOWN";
            map.merge(c, 1L, Long::sum);
        }
        return map;
    }

    private Map<String, Long> byPriority(List<Session> sessions) {
        Map<String, Long> map = new LinkedHashMap<>();
        for (Session s : sessions) {
            String p = s.getPriority() != null ? s.getPriority() : "UNKNOWN";
            map.merge(p, 1L, Long::sum);
        }
        return map;
    }

    private Map<String, Long> escalateReasons(List<Session> sessions) {
        Map<String, Long> map = new LinkedHashMap<>();
        for (Session s : sessions) {
            if (!isEscalated(s)) continue;
            String r = s.getEscalateReason() != null && !s.getEscalateReason().isBlank()
                    ? s.getEscalateReason() : "Unspecified";
            map.merge(r, 1L, Long::sum);
        }
        return map;
    }

    private List<DailyCount> dailyVolume(List<Session> sessions, int days) {
        LocalDate today = LocalDate.now();
        Map<String, Long> counts = new LinkedHashMap<>();
        for (int i = days - 1; i >= 0; i--) {
            counts.put(today.minusDays(i).toString(), 0L);
        }
        for (Session s : sessions) {
            if (s.getStartedAt() == null) continue;
            String d = s.getStartedAt().toLocalDate().toString();
            if (counts.containsKey(d)) counts.merge(d, 1L, Long::sum);
        }
        return counts.entrySet().stream()
                .map(e -> new DailyCount(e.getKey(), e.getValue()))
                .collect(Collectors.toList());
    }

    private List<NodeVisitCount> mostVisited(List<Session> sessions) {
        Map<Long, Long> nodeVisitCounts = new HashMap<>();
        for (Session session : sessions) {
            List<SessionPath> paths = sessionPathRepository.findBySessionId(session.getId());
            for (SessionPath path : paths) {
                if (path.getNode() != null) {
                    nodeVisitCounts.merge(path.getNode().getId(), 1L, Long::sum);
                }
            }
        }
        return nodeVisitCounts.entrySet().stream()
                .sorted((a, b) -> Long.compare(b.getValue(), a.getValue()))
                .limit(10)
                .map(e -> {
                    String label = treeNodeRepository.findById(e.getKey())
                            .map(n -> {
                                if (n.getNodeType() != null && n.getNodeType().name().equals("QUESTION")) {
                                    return n.getQuestionText() != null ? n.getQuestionText() : "Node " + e.getKey();
                                }
                                return n.getResolutionText() != null ? n.getResolutionText() : "Node " + e.getKey();
                            })
                            .orElse("Node " + e.getKey());
                    if (label.length() > 80) label = label.substring(0, 77) + "...";
                    return new NodeVisitCount(e.getKey(), label, e.getValue());
                })
                .collect(Collectors.toList());
    }

    private double avgPathDepth(List<Session> sessions) {
        if (sessions.isEmpty()) return 0.0;
        double sum = 0;
        int n = 0;
        for (Session s : sessions) {
            List<SessionPath> paths = sessionPathRepository.findBySessionId(s.getId());
            sum += paths.size();
            n++;
        }
        return n == 0 ? 0.0 : sum / n;
    }

    public TreeAnalyticsResponse getTreeAnalytics(Long treeId, Integer days) {
        Tree tree = treeRepository.findById(treeId)
                .orElseThrow(() -> new IllegalArgumentException("Tree not found with id: " + treeId));

        List<Session> sessions = filterByDays(sessionRepository.findByTreeId(treeId), days);

        long total = sessions.size();
        long resolved = sessions.stream().filter(this::isResolved).count();
        long escalated = sessions.stream().filter(this::isEscalated).count();
        long transfer = sessions.stream().filter(this::isTransfer).count();
        long incomplete = sessions.stream().filter(this::isIncomplete).count();
        long open = sessions.stream().filter(this::isOpen).count();
        long inProgress = Math.max(0, total - resolved - escalated - transfer - incomplete);

        return new TreeAnalyticsResponse(
                tree.getId(),
                tree.getName(),
                total,
                resolved,
                escalated,
                transfer,
                incomplete,
                open,
                inProgress,
                total == 0 ? 0.0 : (resolved * 100.0 / total),
                total == 0 ? 0.0 : (escalated * 100.0 / total),
                avgSeconds(sessions),
                medianSeconds(sessions),
                avgPathDepth(sessions),
                mostVisited(sessions),
                byChannel(sessions),
                byPriority(sessions),
                escalateReasons(sessions),
                dailyVolume(sessions, days != null && days > 0 ? days : 14)
        );
    }

    public OverviewAnalyticsResponse getOverview(Integer days) {
        List<Session> sessions = filterByDays(sessionRepository.findAll(), days);

        long total = sessions.size();
        long resolved = sessions.stream().filter(this::isResolved).count();
        long escalated = sessions.stream().filter(this::isEscalated).count();
        long transfer = sessions.stream().filter(this::isTransfer).count();
        long incomplete = sessions.stream().filter(this::isIncomplete).count();
        long open = sessions.stream().filter(this::isOpen).count();

        Map<Long, List<Session>> byAgent = sessions.stream()
                .filter(s -> s.getAgent() != null)
                .collect(Collectors.groupingBy(s -> s.getAgent().getId()));

        List<AgentStat> leaderboard = byAgent.entrySet().stream()
                .map(e -> {
                    List<Session> list = e.getValue();
                    long t = list.size();
                    long r = list.stream().filter(this::isResolved).count();
                    long esc = list.stream().filter(this::isEscalated).count();
                    String name = list.get(0).getAgent().getName();
                    return new AgentStat(
                            e.getKey(),
                            name,
                            t,
                            r,
                            esc,
                            t == 0 ? 0.0 : (r * 100.0 / t),
                            avgSeconds(list)
                    );
                })
                .sorted((a, b) -> Long.compare(b.getTotalSessions(), a.getTotalSessions()))
                .collect(Collectors.toList());

        Map<Long, List<Session>> byTree = sessions.stream()
                .filter(s -> s.getTree() != null)
                .collect(Collectors.groupingBy(s -> s.getTree().getId()));

        List<TreeSummary> treeSummaries = byTree.entrySet().stream()
                .map(e -> {
                    List<Session> list = e.getValue();
                    long t = list.size();
                    long r = list.stream().filter(this::isResolved).count();
                    return new TreeSummary(
                            e.getKey(),
                            list.get(0).getTree().getName(),
                            t,
                            r,
                            t == 0 ? 0.0 : (r * 100.0 / t)
                    );
                })
                .sorted((a, b) -> Long.compare(b.getTotalSessions(), a.getTotalSessions()))
                .collect(Collectors.toList());

        return new OverviewAnalyticsResponse(
                total,
                resolved,
                escalated,
                transfer,
                incomplete,
                open,
                total == 0 ? 0.0 : (resolved * 100.0 / total),
                total == 0 ? 0.0 : (escalated * 100.0 / total),
                avgSeconds(sessions),
                byChannel(sessions),
                byPriority(sessions),
                escalateReasons(sessions),
                dailyVolume(sessions, days != null && days > 0 ? days : 14),
                leaderboard,
                treeSummaries
        );
    }
}