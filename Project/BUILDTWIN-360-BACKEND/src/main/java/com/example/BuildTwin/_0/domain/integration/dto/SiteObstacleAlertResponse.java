package com.example.BuildTwin._0.domain.integration.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.*;

import java.time.LocalDate;
import java.util.List;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Schema(description = "Site Obstacle / Blocker Escalation Response")
public class SiteObstacleAlertResponse {

    @Schema(description = "Created Issue or Blocker ID", example = "12")
    private Long issueId;

    @Schema(description = "Generated tracking ticket number", example = "BLK-PRJ1-1776077700000")
    private String ticketNumber;

    @Schema(description = "Issue type", example = "BLOCKER")
    private String issueType;

    @Schema(description = "Severity", example = "CRITICAL")
    private String severity;

    @Schema(description = "Current status", example = "OPEN")
    private String status;

    @Schema(description = "Target SLA resolution date")
    private LocalDate targetResolutionDate;

    @Schema(description = "List of dispatched alert notifications with roles")
    private List<String> dispatchedRoleAlerts;

    @Schema(description = "Summary message")
    private String message;
}

