package com.contactcenter.contactcenterkb.controller;

import com.contactcenter.contactcenterkb.dto.CompleteSessionRequest;
import com.contactcenter.contactcenterkb.dto.SessionResponse;
import com.contactcenter.contactcenterkb.dto.StartSessionRequest;
import com.contactcenter.contactcenterkb.entity.Session;
import com.contactcenter.contactcenterkb.entity.User;
import com.contactcenter.contactcenterkb.repository.UserRepository;
import com.contactcenter.contactcenterkb.service.SessionService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/sessions")
@RequiredArgsConstructor
public class SessionController {

    private final SessionService sessionService;
    private final UserRepository userRepository;

    private User currentUser() {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));
    }

    @PostMapping("/start")
    public ResponseEntity<SessionResponse> startSession(@Valid @RequestBody StartSessionRequest request) {
        User agent = currentUser();
        Session session = sessionService.startSession(
                request.getTreeId(),
                agent,
                request.getTicketRef(),
                request.getCustomerPhone(),
                request.getCustomerAccount(),
                request.getChannel(),
                request.getPriority()
        );
        return ResponseEntity.ok(sessionService.toResponse(session));
    }

    /** Agent: only my sessions */
    @GetMapping("/mine")
    public ResponseEntity<List<SessionResponse>> getMySessions() {
        User me = currentUser();
        List<SessionResponse> sessions = sessionService.getSessionsByAgent(me.getId()).stream()
                .map(sessionService::toResponse)
                .collect(Collectors.toList());
        return ResponseEntity.ok(sessions);
    }

    /** Admin / Supervisor: all sessions */
    @PreAuthorize("hasAnyRole('ADMIN','SUPERVISOR')")
    @GetMapping
    public ResponseEntity<List<SessionResponse>> getAllSessions() {
        List<SessionResponse> sessions = sessionService.getAllSessions().stream()
                .map(sessionService::toResponse)
                .collect(Collectors.toList());
        return ResponseEntity.ok(sessions);
    }

    @GetMapping("/{id}")
    public ResponseEntity<SessionResponse> getSessionById(@PathVariable Long id) {
        return ResponseEntity.ok(sessionService.toResponse(sessionService.getSessionById(id)));
    }

    @GetMapping("/agent/{agentId}")
    public ResponseEntity<List<SessionResponse>> getSessionsByAgent(@PathVariable Long agentId) {
        List<SessionResponse> sessions = sessionService.getSessionsByAgent(agentId).stream()
                .map(sessionService::toResponse)
                .collect(Collectors.toList());
        return ResponseEntity.ok(sessions);
    }

    @GetMapping("/tree/{treeId}")
    public ResponseEntity<List<SessionResponse>> getSessionsByTree(@PathVariable Long treeId) {
        List<SessionResponse> sessions = sessionService.getSessionsByTree(treeId).stream()
                .map(sessionService::toResponse)
                .collect(Collectors.toList());
        return ResponseEntity.ok(sessions);
    }

    @PutMapping("/{id}/resolve")
    public ResponseEntity<SessionResponse> resolveSession(@PathVariable Long id) {
        return ResponseEntity.ok(sessionService.toResponse(sessionService.resolveSession(id)));
    }

    @PutMapping("/{id}/escalate")
    public ResponseEntity<SessionResponse> escalateSession(@PathVariable Long id) {
        return ResponseEntity.ok(sessionService.toResponse(sessionService.escalateSession(id)));
    }

    /** Preferred: save notes + outcome in one call */
    @PutMapping("/{id}/complete")
    public ResponseEntity<SessionResponse> completeSession(
            @PathVariable Long id,
            @Valid @RequestBody CompleteSessionRequest request) {
        Session session = sessionService.completeSession(
                id,
                request.getOutcome(),
                request.getNotes(),
                request.getEscalateReason()
        );
        return ResponseEntity.ok(sessionService.toResponse(session));
    }
}