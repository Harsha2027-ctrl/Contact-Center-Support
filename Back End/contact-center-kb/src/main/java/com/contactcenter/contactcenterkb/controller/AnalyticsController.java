package com.contactcenter.contactcenterkb.controller;

import com.contactcenter.contactcenterkb.dto.OverviewAnalyticsResponse;
import com.contactcenter.contactcenterkb.dto.TreeAnalyticsResponse;
import com.contactcenter.contactcenterkb.service.AnalyticsService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/analytics")
@RequiredArgsConstructor
@PreAuthorize("hasAnyRole('ADMIN','SUPERVISOR')")
public class AnalyticsController {

    private final AnalyticsService analyticsService;

    @GetMapping("/tree/{treeId}")
    public ResponseEntity<TreeAnalyticsResponse> getTreeAnalytics(
            @PathVariable Long treeId,
            @RequestParam(required = false) Integer days) {
        return ResponseEntity.ok(analyticsService.getTreeAnalytics(treeId, days));
    }

    @GetMapping("/overview")
    public ResponseEntity<OverviewAnalyticsResponse> getOverview(
            @RequestParam(required = false) Integer days) {
        return ResponseEntity.ok(analyticsService.getOverview(days));
    }
}