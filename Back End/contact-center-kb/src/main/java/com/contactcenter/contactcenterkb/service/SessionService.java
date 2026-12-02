package com.contactcenter.contactcenterkb.service;

import com.contactcenter.contactcenterkb.dto.SessionResponse;
import com.contactcenter.contactcenterkb.entity.Session;
import com.contactcenter.contactcenterkb.entity.Tree;
import com.contactcenter.contactcenterkb.entity.User;
import com.contactcenter.contactcenterkb.repository.SessionRepository;
import com.contactcenter.contactcenterkb.repository.TreeRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class SessionService {

    private final SessionRepository sessionRepository;
    private final TreeRepository treeRepository;

    public Session startSession(Long treeId, User agent, String ticketRef,
                                String customerPhone, String customerAccount,
                                String channel, String priority) {
        Tree tree = treeRepository.findById(treeId)
                .orElseThrow(() -> new IllegalArgumentException("Tree not found with id: " + treeId));

        Session session = new Session();
        session.setTree(tree);
        session.setAgent(agent);
        session.setTicketRef(ticketRef);
        session.setCustomerPhone(customerPhone);
        session.setCustomerAccount(customerAccount);
        session.setChannel(channel != null ? channel : "CALL");
        session.setPriority(priority != null ? priority : "NORMAL");
        session.setStartedAt(LocalDateTime.now());
        session.setResolved(false);
        session.setEscalated(false);
        session.setOutcome("OPEN");

        return sessionRepository.save(session);
    }

    public Session getSessionById(Long id) {
        return sessionRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Session not found with id: " + id));
    }

    public List<Session> getSessionsByAgent(Long agentId) {
        return sessionRepository.findByAgentIdOrderByStartedAtDesc(agentId);
    }

    public List<Session> getSessionsByTree(Long treeId) {
        return sessionRepository.findByTreeId(treeId);
    }

    public List<Session> getAllSessions() {
        return sessionRepository.findAllByOrderByStartedAtDesc();
    }

    public Session resolveSession(Long id) {
        return completeSession(id, "RESOLVED", null, null);
    }

    public Session escalateSession(Long id) {
        return completeSession(id, "ESCALATED", null, null);
    }

    @Transactional
    public Session completeSession(Long id, String outcome, String notes, String escalateReason) {
        Session session = getSessionById(id);
        String o = outcome != null ? outcome.toUpperCase() : "RESOLVED";
        session.setOutcome(o);
        session.setEndedAt(LocalDateTime.now());
        if (notes != null) {
            session.setNotes(notes);
        }
        if (escalateReason != null) {
            session.setEscalateReason(escalateReason);
        }
        session.setResolved("RESOLVED".equals(o));
        session.setEscalated("ESCALATED".equals(o));
        return sessionRepository.save(session);
    }

    public SessionResponse toResponse(Session session) {
        return new SessionResponse(
                session.getId(),
                session.getTree().getId(),
                session.getTree().getName(),
                session.getAgent() != null ? session.getAgent().getId() : null,
                session.getAgent() != null ? session.getAgent().getName() : null,
                session.getTicketRef(),
                session.getCustomerPhone(),
                session.getCustomerAccount(),
                session.getChannel(),
                session.getPriority(),
                session.getNotes(),
                session.getEscalateReason(),
                session.getOutcome(),
                session.getStartedAt(),
                session.getEndedAt(),
                session.getResolved(),
                session.getEscalated()
        );
    }
}