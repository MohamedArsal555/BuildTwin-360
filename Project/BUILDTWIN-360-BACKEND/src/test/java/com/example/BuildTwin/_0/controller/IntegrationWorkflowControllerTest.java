package com.example.BuildTwin._0.controller;

import com.example.BuildTwin._0.domain.integration.dto.*;
import com.example.BuildTwin._0.domain.integration.service.CrossModuleWorkflowService;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

public class IntegrationWorkflowControllerTest {

    private MockMvc mockMvc;

    private CrossModuleWorkflowService workflowService;
    private IntegrationWorkflowController controller;

    private ObjectMapper objectMapper = new ObjectMapper();

    @BeforeEach
    void setUp() {
        workflowService = Mockito.mock(CrossModuleWorkflowService.class);
        controller = new IntegrationWorkflowController(workflowService);
        mockMvc = MockMvcBuilders.standaloneSetup(controller).build();
    }

    @Test
    void testExecuteSupplyChainFinanceWorkflow_Endpoint() throws Exception {
        SupplyChainFinanceRequest request = SupplyChainFinanceRequest.builder()
                .poId(1L)
                .dcNumber("DC-TATA-991")
                .vehicleNumber("TN-11-AK-4455")
                .gateEntryNumber("GATE-0814")
                .receivedQty(new BigDecimal("10.00"))
                .acceptedQty(new BigDecimal("10.00"))
                .rejectedQty(BigDecimal.ZERO)
                .build();

        SupplyChainFinanceResponse response = SupplyChainFinanceResponse.builder()
                .poId(1L)
                .poNumber("PO-1776000000")
                .poStatus("FULFILLED")
                .grnId(5L)
                .grnNumber("GRN-1776077700000")
                .stockLedgerEntryId(28L)
                .stockReceiptQuantity(new BigDecimal("10.00"))
                .costActualLedgerId(14L)
                .costTransactionId(33L)
                .incurredActualAmount(new BigDecimal("620000.00"))
                .evmRecalculated(true)
                .dispatchedAlerts(List.of("Dispatched alert to proc_ramesh"))
                .executionTimestamp(LocalDateTime.now())
                .workflowStatus("SUCCESS")
                .message("Pipeline completed")
                .build();

        when(workflowService.executeSupplyChainFinanceWorkflow(any())).thenReturn(response);

        mockMvc.perform(post("/api/v1/integration/workflows/supply-chain-finance")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.poStatus").value("FULFILLED"))
                .andExpect(jsonPath("$.data.evmRecalculated").value(true));
    }

    @Test
    void testExecuteSiteObstacleAlertWorkflow_Endpoint() throws Exception {
        SiteObstacleAlertRequest request = SiteObstacleAlertRequest.builder()
                .projectId(1L)
                .title("Tower Crane winch stall")
                .issueType("BLOCKER")
                .severity("CRITICAL")
                .targetResolutionDate(LocalDate.now().plusDays(1))
                .forceDispatch(true)
                .build();

        SiteObstacleAlertResponse response = SiteObstacleAlertResponse.builder()
                .issueId(12L)
                .ticketNumber("BLK-PRJ1-1776077700000")
                .issueType("BLOCKER")
                .severity("CRITICAL")
                .status("OPEN")
                .dispatchedRoleAlerts(List.of("Dispatched alert to PROJECT_MANAGER"))
                .message("Site blocker registered")
                .build();

        when(workflowService.executeSiteObstacleAlertWorkflow(any())).thenReturn(response);

        mockMvc.perform(post("/api/v1/integration/workflows/site-obstacle-alerts")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.ticketNumber").value("BLK-PRJ1-1776077700000"));
    }

    @Test
    void testScanOverdueSla_Endpoint() throws Exception {
        OverdueSlaScanResponse response = OverdueSlaScanResponse.builder()
                .projectId(1L)
                .totalOpenIssuesScanned(10)
                .overdueBreachesFound(2)
                .escalatedTicketNumbers(List.of("ISS-101", "ISS-102"))
                .dispatchedAlerts(List.of("Escalated to PM"))
                .scannedAt(LocalDateTime.now())
                .build();

        when(workflowService.scanAndEscalateOverdueSla(eq(1L))).thenReturn(response);

        mockMvc.perform(post("/api/v1/integration/workflows/scan-overdue-sla/1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.overdueBreachesFound").value(2));
    }

    @Test
    void testGetSystemHealthDiagnostics_Endpoint() throws Exception {
        SystemHealthResponse response = SystemHealthResponse.builder()
                .projectId(1L)
                .projectName("Ashok Grandeur - Padur, Chennai")
                .procurementStockSyncStatus("HEALTHY")
                .stockCostSyncStatus("HEALTHY")
                .labourCostSyncStatus("HEALTHY")
                .qualityNotificationSyncStatus("HEALTHY")
                .documentStorageStatus("OPERATIONAL")
                .activeStorageProvider("LOCAL")
                .overallHealthScore(98.5)
                .build();

        when(workflowService.getSystemHealthDiagnostics(eq(1L))).thenReturn(response);

        mockMvc.perform(get("/api/v1/integration/workflows/health/1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.overallHealthScore").value(98.5));
    }

    @Test
    void testExecuteSupplyChainFinanceWorkflow_InvalidPayload_BadRequest() throws Exception {
        SupplyChainFinanceRequest invalid = new SupplyChainFinanceRequest(); // missing required fields

        mockMvc.perform(post("/api/v1/integration/workflows/supply-chain-finance")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(invalid)))
                .andExpect(status().isBadRequest());
    }
}

