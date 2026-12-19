package com.example.BuildTwin._0.domain.integration.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Schema(description = "Composite 0-100 System integration health diagnostic")
public class SystemHealthResponse {

    @Schema(description = "Project ID", example = "1")
    private Long projectId;

    @Schema(description = "Project Name", example = "Ashok Grandeur - Padur, Chennai")
    private String projectName;

    @Schema(description = "Procurement to Stock sync health", example = "HEALTHY")
    private String procurementStockSyncStatus;

    @Schema(description = "Stock consumption to Cost ledger sync health", example = "HEALTHY")
    private String stockCostSyncStatus;

    @Schema(description = "Labour muster to Wage ledger sync health", example = "HEALTHY")
    private String labourCostSyncStatus;

    @Schema(description = "Quality alerts and notification engine sync health", example = "HEALTHY")
    private String qualityNotificationSyncStatus;

    @Schema(description = "Cloud/Local document repository status", example = "OPERATIONAL")
    private String documentStorageStatus;

    @Schema(description = "Active storage provider (LOCAL, S3, MINIO)", example = "LOCAL")
    private String activeStorageProvider;

    @Schema(description = "Total Purchase Orders", example = "15")
    private long totalPurchaseOrders;

    @Schema(description = "Total GRNs Inwarded", example = "12")
    private long totalGrnsInwarded;

    @Schema(description = "Total Stock Ledger Transactions", example = "84")
    private long totalStockLedgerTransactions;

    @Schema(description = "Total Cost Actual Ledger Entries", example = "56")
    private long totalCostActualEntries;

    @Schema(description = "Total Actual Spend Materialized in INR", example = "18450000.00")
    private BigDecimal totalActualSpendInr;

    @Schema(description = "Active site blockers", example = "0")
    private long activeBlockers;

    @Schema(description = "Overdue SLA breaches", example = "0")
    private long overdueSlaIssues;

    @Schema(description = "Composite health diagnostic score (0 to 100)", example = "98.5")
    private double overallHealthScore;

    @Schema(description = "Diagnostic check timestamp")
    private LocalDateTime checkedAt;
}

