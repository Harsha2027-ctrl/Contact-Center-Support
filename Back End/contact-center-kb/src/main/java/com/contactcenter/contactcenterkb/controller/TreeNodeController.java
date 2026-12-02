package com.contactcenter.contactcenterkb.controller;

import com.contactcenter.contactcenterkb.dto.NodeWithOptionsResponse;
import com.contactcenter.contactcenterkb.dto.TreeNodeRequest;
import com.contactcenter.contactcenterkb.dto.TreeNodeResponse;
import com.contactcenter.contactcenterkb.entity.TreeNode;
import com.contactcenter.contactcenterkb.service.TreeNodeService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/tree-nodes")
@RequiredArgsConstructor
public class TreeNodeController {

    private final TreeNodeService treeNodeService;

    @PreAuthorize("hasRole('ADMIN')")
    @PostMapping
    public ResponseEntity<TreeNodeResponse> createNode(@Valid @RequestBody TreeNodeRequest request) {
        TreeNode node = treeNodeService.createNode(
                request.getTreeId(),
                request.getNodeType(),
                request.getQuestionText(),
                request.getResolutionText(),
                request.getParentNodeId()
        );
        return ResponseEntity.ok(treeNodeService.toResponse(node));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @PutMapping("/{id}")
    public ResponseEntity<TreeNodeResponse> updateNode(
            @PathVariable Long id,
            @Valid @RequestBody TreeNodeRequest request) {
        TreeNode node = treeNodeService.updateNode(
                id,
                request.getNodeType(),
                request.getQuestionText(),
                request.getResolutionText()
        );
        return ResponseEntity.ok(treeNodeService.toResponse(node));
    }

    @GetMapping("/tree/{treeId}")
    public ResponseEntity<List<TreeNodeResponse>> getNodesByTree(@PathVariable Long treeId) {
        List<TreeNodeResponse> nodes = treeNodeService.getNodesByTree(treeId).stream()
                .map(treeNodeService::toResponse)
                .collect(Collectors.toList());
        return ResponseEntity.ok(nodes);
    }

    @GetMapping("/tree/{treeId}/root")
    public ResponseEntity<TreeNodeResponse> getRootNode(@PathVariable Long treeId) {
        return ResponseEntity.ok(treeNodeService.toResponse(treeNodeService.getRootNode(treeId)));
    }

    @GetMapping("/{id}")
    public ResponseEntity<TreeNodeResponse> getNodeById(@PathVariable Long id) {
        return ResponseEntity.ok(treeNodeService.toResponse(treeNodeService.getNodeById(id)));
    }

    @GetMapping("/{id}/with-options")
    public ResponseEntity<NodeWithOptionsResponse> getNodeWithOptions(@PathVariable Long id) {
        return ResponseEntity.ok(treeNodeService.getNodeWithOptions(id));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteNode(@PathVariable Long id) {
        treeNodeService.deleteNode(id);
        return ResponseEntity.noContent().build();
    }
}