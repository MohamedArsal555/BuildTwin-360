package com.example.BuildTwin._0.domain.integration.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.*;

import java.math.BigDecimal;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Schema(description = "Request payload for executing the autonomous Supply Chain to Finance workflow")
public class SupplyChainFinanceRequest {

    @NotNull(message = "Purchase Order ID is required")
    @Schema(description = "Target Purchase Order ID", example = "1")
    private Long poId;

    @NotBlank(message = "Delivery Challan number is required")
    @Schema(description = "Vendor Delivery Challan (DC) Slip Number", example = "DC-TATA-991")
    private String dcNumber;

    @NotBlank(message = "Vehicle number is required")
    @Schema(description = "Site Gate Entry Vehicle Registration", example = "TN-11-AK-4455")
    private String vehicleNumber;

    @NotBlank(message = "Gate entry number is required")
    @Schema(description = "Gate security tracking register number", example = "GATE-0814")
    private String gateEntryNumber;

    @NotNull(message = "Received quantity is required")
    @DecimalMin(value = "0.01", message = "Received quantity must be positive")
    @Schema(description = "Total physical quantity delivered", example = "10.00")
    private BigDecimal receivedQty;

    @NotNull(message = "Accepted quantity is required")
    @DecimalMin(value = "0.00", message = "Accepted quantity cannot be negative")
    @Schema(description = "Inspected and accepted quantity for stock inward", example = "10.00")
    private BigDecimal acceptedQty;

    @Builder.Default
    @Schema(description = "Defective/rejected quantity", example = "0.00")
    private BigDecimal rejectedQty = BigDecimal.ZERO;

    @Schema(description = "Rejection or damage reason if rejectedQty > 0", example = "None")
    private String rejectionReason;

    @Schema(description = "Site store keeper / supervisor name who verified the delivery", example = "StoreKeeper_Ramesh")
    private String receivedBy;
}

