package com.contactcenter.contactcenterkb.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class AgentStat {
    private Long agentId;
    private String agentName;
    private Long totalSessions;
    private Long resolvedCount;
    private Long escalatedCount;
    private Double resolutionRatePercent;
    private Double avgResolutionTimeSeconds;
}