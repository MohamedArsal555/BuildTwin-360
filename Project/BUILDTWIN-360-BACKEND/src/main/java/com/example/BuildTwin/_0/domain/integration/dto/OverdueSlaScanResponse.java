package com.example.BuildTwin._0.domain.integration.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.*;

import java.time.LocalDateTime;
import java.util.List;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Schema(description = "Overdue SLA escalation batch scan response")
public class OverdueSlaScanResponse {

    @Schema(description = "Project ID", example = "1")
    private Long projectId;

    @Schema(description = "Total open issues and snags evaluated", example = "15")
    private int totalOpenIssuesScanned;

    @Schema(description = "Count of tickets found past SLA target date", example = "3")
    private int overdueBreachesFound;

    @Schema(description = "List of escalated ticket numbers")
    private List<String> escalatedTicketNumbers;

    @Schema(description = "List of dispatched escalation alerts")
    private List<String> dispatchedAlerts;

    @Schema(description = "Scan timestamp")
    private LocalDateTime scannedAt;
}

