package com.example.BuildTwin._0.domain.integration.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Schema(description = "Supply Chain to Finance autonomous execution result")
public class SupplyChainFinanceResponse {

    @Schema(description = "Target Purchase Order ID", example = "1")
    private Long poId;

    @Schema(description = "Purchase Order Number", example = "PO-1776000000")
    private String poNumber;

    @Schema(description = "Updated PO status", example = "FULFILLED")
    private String poStatus;

    @Schema(description = "Generated GRN ID", example = "5")
    private Long grnId;

    @Schema(description = "Generated GRN tracking number", example = "GRN-1776077700000")
    private String grnNumber;

    @Schema(description = "Stock Ledger immutable receipt transaction ID", example = "28")
    private Long stockLedgerEntryId;

    @Schema(description = "Stock receipt quantity inwarded", example = "10.00")
    private BigDecimal stockReceiptQuantity;

    @Schema(description = "Cost Actual Ledger entry ID", example = "14")
    private Long costActualLedgerId;

    @Schema(description = "Cost Transaction tracking ID", example = "33")
    private Long costTransactionId;

    @Schema(description = "Incurred Actual Amount in INR", example = "620000.00")
    private BigDecimal incurredActualAmount;

    @Schema(description = "Whether EVM snapshot was recalculated", example = "true")
    private boolean evmRecalculated;

    @Schema(description = "Live recalculated EVM performance metrics")
    private LiveEvmMetrics liveEvmMetrics;

    @Schema(description = "List of alert messages dispatched to domain roles")
    private List<String> dispatchedAlerts;

    @Schema(description = "Timestamp when workflow finished execution")
    private LocalDateTime executionTimestamp;

    @Schema(description = "Overall workflow status", example = "SUCCESS")
    private String workflowStatus;

    @Schema(description = "Summary message detailing the pipeline results")
    private String message;

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    @Schema(description = "Live EVM performance metrics")
    public static class LiveEvmMetrics {
        private Long projectId;
        private BigDecimal budgetAtCompletion;
        private BigDecimal plannedValue;
        private BigDecimal earnedValue;
        private BigDecimal actualCost;
        private BigDecimal scheduleVariance;
        private BigDecimal costVariance;
        private BigDecimal schedulePerformanceIndex;
        private BigDecimal costPerformanceIndex;
    }
}

