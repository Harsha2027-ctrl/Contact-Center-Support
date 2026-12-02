package com.contactcenter.contactcenterkb.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Entity
@Table(name = "sessions")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class Session {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne
    @JoinColumn(name = "agent_id", nullable = false)
    private User agent;

    @ManyToOne
    @JoinColumn(name = "tree_id", nullable = false)
    private Tree tree;

    @Column(name = "ticket_ref")
    private String ticketRef;

    @Column(name = "customer_phone")
    private String customerPhone;

    @Column(name = "customer_account")
    private String customerAccount;

    @Column(length = 32)
    private String channel;

    @Column(length = 32)
    private String priority;

    @Column(columnDefinition = "TEXT")
    private String notes;

    @Column(name = "escalate_reason")
    private String escalateReason;

    /** OPEN, RESOLVED, ESCALATED, TRANSFER, INCOMPLETE */
    @Column(nullable = false, length = 32)
    private String outcome = "OPEN";

    @Column(name = "started_at", nullable = false)
    private LocalDateTime startedAt = LocalDateTime.now();

    @Column(name = "ended_at")
    private LocalDateTime endedAt;

    @Column(nullable = false)
    private Boolean resolved = false;

    @Column(nullable = false)
    private Boolean escalated = false;
}