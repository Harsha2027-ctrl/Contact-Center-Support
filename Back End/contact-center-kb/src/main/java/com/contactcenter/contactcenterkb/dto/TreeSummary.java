package com.contactcenter.contactcenterkb.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class TreeSummary {
    private Long treeId;
    private String treeName;
    private Long totalSessions;
    private Long resolvedCount;
    private Double resolutionRatePercent;
}