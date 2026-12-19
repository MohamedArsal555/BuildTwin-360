package com.example.BuildTwin._0.controller;

import com.example.BuildTwin._0.domain.integration.dto.*;
import com.example.BuildTwin._0.domain.integration.service.CrossModuleWorkflowService;
import com.example.BuildTwin._0.dto.ApiResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@Slf4j
@RestController
@RequestMapping("/api/v1/integration/workflows")
@RequiredArgsConstructor
@Tag(name = "17. Cross-Module Deep Workflows", description = "Autonomous cross-module integration pipelines: Supply Chain to Finance, Site Obstacle to Alerts, SLA Escalations & System Diagnostics (Epic 8)")
public class IntegrationWorkflowController {

    private final CrossModuleWorkflowService workflowService;

    @PostMapping("/supply-chain-finance")
    @PreAuthorize("hasAnyRole('ADMIN', 'PROJECT_MANAGER', 'PROCUREMENT_STORE', 'QUANTITY_COST_COORDINATOR')")
    @Operation(summary = "Autonomous Supply Chain to Finance Pipeline (Epic 8.8)", description = "Executes complete pipeline: PO verification -> GRN Gate Entry -> Stock Ledger Inwarding -> Cost Actuals Materialization -> EVM Metrics Recalculation -> Role Alerts Dispatch.", security = @SecurityRequirement(name = "BearerAuth"))
    public ResponseEntity<ApiResponse<SupplyChainFinanceResponse>> executeSupplyChainFinanceWorkflow(
            @Valid @RequestBody SupplyChainFinanceRequest request) {

        SupplyChainFinanceResponse response = workflowService.executeSupplyChainFinanceWorkflow(request);
        return new ResponseEntity<>(ApiResponse.created(response, "Supply Chain to Finance workflow executed successfully"), HttpStatus.CREATED);
    }

    @PostMapping("/site-obstacle-alerts")
    @PreAuthorize("hasAnyRole('ADMIN', 'SITE_ENGINEER', 'SITE_SUPERVISOR', 'PROJECT_MANAGER', 'DIRECTOR')")
    @Operation(summary = "Site Obstacle to Alerts Escalation Pipeline (Epic 8.9)", description = "Captures critical site blocker/obstacle, establishes SLA target, and broadcasts URGENT notifications to leadership.", security = @SecurityRequirement(name = "BearerAuth"))
    public ResponseEntity<ApiResponse<SiteObstacleAlertResponse>> executeSiteObstacleAlertWorkflow(
            @Valid @RequestBody SiteObstacleAlertRequest request) {

        SiteObstacleAlertResponse response = workflowService.executeSiteObstacleAlertWorkflow(request);
        return new ResponseEntity<>(ApiResponse.created(response, "Site obstacle registered and alerts dispatched successfully"), HttpStatus.CREATED);
    }

    @PostMapping("/scan-overdue-sla/{projectId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'PROJECT_MANAGER', 'DIRECTOR', 'QUALITY_ENGINEER')")
    @Operation(summary = "Scan and Escalate Overdue SLA Tickets (Epic 8.10)", description = "Scans all open snags, NCRs, and blockers past SLA deadline and dispatches red escalation alerts.", security = @SecurityRequirement(name = "BearerAuth"))
    public ResponseEntity<ApiResponse<OverdueSlaScanResponse>> scanOverdueSla(@PathVariable Long projectId) {
        OverdueSlaScanResponse response = workflowService.scanAndEscalateOverdueSla(projectId);
        return ResponseEntity.ok(ApiResponse.success(response, "Overdue SLA scan completed successfully"));
    }

    @GetMapping("/health/{projectId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'DIRECTOR', 'PROJECT_MANAGER', 'DATA_ANALYST', 'AUDITOR')")
    @Operation(summary = "System Integration Health Diagnostics (Epic 8.11)", description = "Generates a composite 0-100 diagnostic score across procurement, stock ledger, cost actuals, quality, and document storage sync.", security = @SecurityRequirement(name = "BearerAuth"))
    public ResponseEntity<ApiResponse<SystemHealthResponse>> getSystemHealthDiagnostics(@PathVariable Long projectId) {
        SystemHealthResponse response = workflowService.getSystemHealthDiagnostics(projectId);
        return ResponseEntity.ok(ApiResponse.success(response, "System integration health retrieved successfully"));
    }
}

