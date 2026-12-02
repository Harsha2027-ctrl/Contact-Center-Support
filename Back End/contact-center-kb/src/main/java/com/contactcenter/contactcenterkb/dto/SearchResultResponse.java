package com.contactcenter.contactcenterkb.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class SearchResultResponse {

    private Long nodeId;
    private Long treeId;
    private String treeName;
    private String categoryName;
    private Boolean treePublished;
    private String nodeType;
    private String matchedText;
    private Double relevanceScore;
    private List<String> matchedKeywords;
    private String snippet;
}