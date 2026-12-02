package com.contactcenter.contactcenterkb.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;
import java.util.Map;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class TreeAnalyticsResponse {

    private Long treeId;
    private String treeName;
    private Long totalSessions;
    private Long resolvedCount;
    private Long escalatedCount;
    private Long transferCount;
    private Long incompleteCount;
    private Long openCount;
    private Long inProgressCount;
    private Double resolutionRatePercent;
    private Double escalationRatePercent;
    private Double avgResolutionTimeSeconds;
    private Double medianResolutionTimeSeconds;
    private Double avgPathDepth;
    private List<NodeVisitCount> mostVisitedNodes;
    private Map<String, Long> byChannel;
    private Map<String, Long> byPriority;
    private Map<String, Long> escalateReasonCounts;
    private List<DailyCount> dailyVolume;
}