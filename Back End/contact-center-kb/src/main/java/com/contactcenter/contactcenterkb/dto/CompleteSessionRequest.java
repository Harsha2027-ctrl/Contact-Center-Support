package com.contactcenter.contactcenterkb.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class CompleteSessionRequest {

    /** RESOLVED, ESCALATED, TRANSFER, INCOMPLETE */
    @NotBlank
    private String outcome;

    private String notes;
    private String escalateReason;
}