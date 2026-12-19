package com.example.BuildTwin._0.domain.integration.service;

import com.example.BuildTwin._0.domain.cost.repository.CostActualLedgerRepository;
import com.example.BuildTwin._0.domain.cost.repository.CostTransactionRepository;
import com.example.BuildTwin._0.domain.integration.dto.*;
import com.example.BuildTwin._0.domain.integration.service.impl.CrossModuleWorkflowServiceImpl;
import com.example.BuildTwin._0.domain.issues.enums.IssueStatus;
import com.example.BuildTwin._0.domain.issues.model.ProjectIssue;
import com.example.BuildTwin._0.domain.issues.repository.IssueBlockerRepository;
import com.example.BuildTwin._0.domain.issues.repository.ProjectIssueRepository;
import com.example.BuildTwin._0.domain.materials.model.Material;
import com.example.BuildTwin._0.domain.materials.repository.MaterialRepository;
import com.example.BuildTwin._0.domain.materials.repository.StockLedgerRepository;
import com.example.BuildTwin._0.domain.notifications.service.NotificationService;
import com.example.BuildTwin._0.domain.procurement.model.Grn;
import com.example.BuildTwin._0.domain.procurement.model.PurchaseOrder;
import com.example.BuildTwin._0.domain.procurement.repository.GrnRepository;
import com.example.BuildTwin._0.domain.procurement.repository.PurchaseOrderRepository;
import com.example.BuildTwin._0.domain.projects.model.Project;
import com.example.BuildTwin._0.domain.projects.repository.ProjectRepository;
import com.example.BuildTwin._0.domain.storage.service.StorageService;
import com.example.BuildTwin._0.exception.BadRequestException;
import com.example.BuildTwin._0.exception.ResourceNotFoundException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Collections;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

public class CrossModuleWorkflowServiceTest {

    private PurchaseOrderRepository purchaseOrderRepository;
    private GrnRepository grnRepository;
    private MaterialRepository materialRepository;
    private StockLedgerRepository stockLedgerRepository;
    private CostActualLedgerRepository costActualLedgerRepository;
    private CostTransactionRepository costTransactionRepository;
    private ProjectIssueRepository projectIssueRepository;
    private IssueBlockerRepository issueBlockerRepository;
    private ProjectRepository projectRepository;
    private NotificationService notificationService;
    private StorageService storageService;

    private CrossModuleWorkflowServiceImpl workflowService;

    private PurchaseOrder samplePo;
    private Material sampleMaterial;

    @BeforeEach
    void setUp() {
        purchaseOrderRepository = Mockito.mock(PurchaseOrderRepository.class);
        grnRepository = Mockito.mock(GrnRepository.class);
        materialRepository = Mockito.mock(MaterialRepository.class);
        stockLedgerRepository = Mockito.mock(StockLedgerRepository.class);
        costActualLedgerRepository = Mockito.mock(CostActualLedgerRepository.class);
        costTransactionRepository = Mockito.mock(CostTransactionRepository.class);
        projectIssueRepository = Mockito.mock(ProjectIssueRepository.class);
        issueBlockerRepository = Mockito.mock(IssueBlockerRepository.class);
        projectRepository = Mockito.mock(ProjectRepository.class);
        notificationService = Mockito.mock(NotificationService.class);
        storageService = Mockito.mock(StorageService.class);

        workflowService = new CrossModuleWorkflowServiceImpl(
                purchaseOrderRepository,
                grnRepository,
                materialRepository,
                stockLedgerRepository,
                costActualLedgerRepository,
                costTransactionRepository,
                projectIssueRepository,
                issueBlockerRepository,
                projectRepository,
                notificationService,
                storageService
        );

        sampleMaterial = Material.builder()
                .id(1L)
                .materialCode("STEEL-TMT-16")
                .name("TMT Steel Bars 16mm")
                .currentStock(new BigDecimal("20.00"))
                .standardRate(new BigDecimal("62000.00"))
                .unit(null)
                .build();

        samplePo = PurchaseOrder.builder()
                .id(1L)
                .poNumber("PO-1776000000")
                .materialId(1L)
                .projectId(1L)
                .orderQty(new BigDecimal("10.00"))
                .unitRate(new BigDecimal("62000.00"))
                .status("ISSUED")
                .build();
    }

    @Test
    void testExecuteSupplyChainFinanceWorkflow_Success_Fulfilled() {
        SupplyChainFinanceRequest request = SupplyChainFinanceRequest.builder()
                .poId(1L)
                .dcNumber("DC-TATA-991")
                .vehicleNumber("TN-11-AK-4455")
                .gateEntryNumber("GATE-0814")
                .receivedQty(new BigDecimal("10.00"))
                .acceptedQty(new BigDecimal("10.00"))
                .rejectedQty(BigDecimal.ZERO)
                .build();

        when(purchaseOrderRepository.findById(1L)).thenReturn(Optional.of(samplePo));
        when(materialRepository.findById(1L)).thenReturn(Optional.of(sampleMaterial));
        when(grnRepository.save(any(Grn.class))).thenAnswer(inv -> {
            Grn g = inv.getArgument(0);
            g.setId(5L);
            return g;
        });
        when(stockLedgerRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));
        when(costActualLedgerRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));
        when(costTransactionRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));
        when(projectRepository.findById(1L)).thenReturn(Optional.of(Project.builder().id(1L).estimatedBudget(new BigDecimal("45000000.00")).build()));

        SupplyChainFinanceResponse response = workflowService.executeSupplyChainFinanceWorkflow(request);

        assertNotNull(response);
        assertEquals("FULFILLED", response.getPoStatus());
        assertEquals("SUCCESS", response.getWorkflowStatus());
        assertEquals(new BigDecimal("620000.00"), response.getIncurredActualAmount());
        assertTrue(response.isEvmRecalculated());
        assertNotNull(response.getLiveEvmMetrics());
        assertEquals(new BigDecimal("45000000.00"), response.getLiveEvmMetrics().getBudgetAtCompletion());
        verify(materialRepository).save(any(Material.class));
        verify(stockLedgerRepository).save(any());
        verify(costActualLedgerRepository).save(any());
        verify(purchaseOrderRepository).save(any());
    }

    @Test
    void testExecuteSupplyChainFinanceWorkflow_PartiallyFulfilled() {
        SupplyChainFinanceRequest request = SupplyChainFinanceRequest.builder()
                .poId(1L)
                .dcNumber("DC-991")
                .vehicleNumber("TN-01")
                .gateEntryNumber("G-01")
                .receivedQty(new BigDecimal("5.00"))
                .acceptedQty(new BigDecimal("5.00"))
                .build();

        when(purchaseOrderRepository.findById(1L)).thenReturn(Optional.of(samplePo));
        when(materialRepository.findById(1L)).thenReturn(Optional.of(sampleMaterial));
        when(grnRepository.save(any(Grn.class))).thenAnswer(inv -> inv.getArgument(0));
        when(stockLedgerRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));
        when(costActualLedgerRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));
        when(costTransactionRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));

        SupplyChainFinanceResponse response = workflowService.executeSupplyChainFinanceWorkflow(request);

        assertNotNull(response);
        assertEquals("PARTIALLY_FULFILLED", response.getPoStatus());
    }

    @Test
    void testExecuteSupplyChainFinanceWorkflow_PoNotFound_ThrowsResourceNotFound() {
        SupplyChainFinanceRequest request = SupplyChainFinanceRequest.builder().poId(999L).build();
        when(purchaseOrderRepository.findById(999L)).thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class, () -> workflowService.executeSupplyChainFinanceWorkflow(request));
    }

    @Test
    void testExecuteSupplyChainFinanceWorkflow_PoAlreadyFulfilled_ThrowsBadRequest() {
        samplePo.setStatus("FULFILLED");
        SupplyChainFinanceRequest request = SupplyChainFinanceRequest.builder().poId(1L).build();
        when(purchaseOrderRepository.findById(1L)).thenReturn(Optional.of(samplePo));

        assertThrows(BadRequestException.class, () -> workflowService.executeSupplyChainFinanceWorkflow(request));
    }

    @Test
    void testExecuteSiteObstacleAlertWorkflow_Success() {
        SiteObstacleAlertRequest request = SiteObstacleAlertRequest.builder()
                .projectId(1L)
                .title("Tower Crane winch stall")
                .issueType("BLOCKER")
                .severity("CRITICAL")
                .targetResolutionDate(LocalDate.now().plusDays(1))
                .forceDispatch(true)
                .build();

        when(projectIssueRepository.save(any(ProjectIssue.class))).thenAnswer(inv -> {
            ProjectIssue pi = inv.getArgument(0);
            pi.setId(10L);
            return pi;
        });

        SiteObstacleAlertResponse response = workflowService.executeSiteObstacleAlertWorkflow(request);

        assertNotNull(response);
        assertEquals(10L, response.getIssueId());
        assertTrue(response.getTicketNumber().startsWith("BLK-PRJ1-"));
        assertEquals("CRITICAL", response.getSeverity());
        assertEquals("OPEN", response.getStatus());
        assertEquals(3, response.getDispatchedRoleAlerts().size());
        verify(issueBlockerRepository).save(any());
    }

    @Test
    void testScanAndEscalateOverdueSla_BreachesFoundAndEscalated() {
        ProjectIssue overdueIssue = ProjectIssue.builder()
                .id(1L)
                .ticketNumber("ISS-101")
                .title("Foundation crack")
                .status(IssueStatus.OPEN)
                .targetResolutionDate(LocalDate.now().minusDays(2))
                .build();

        when(projectIssueRepository.findByProjectId(1L)).thenReturn(List.of(overdueIssue));

        OverdueSlaScanResponse response = workflowService.scanAndEscalateOverdueSla(1L);

        assertNotNull(response);
        assertEquals(1, response.getTotalOpenIssuesScanned());
        assertEquals(1, response.getOverdueBreachesFound());
        assertTrue(response.getEscalatedTicketNumbers().contains("ISS-101"));
        verify(notificationService).dispatchNotification(any());
    }

    @Test
    void testGetSystemHealthDiagnostics_HealthyScore() {
        when(projectRepository.findById(1L)).thenReturn(Optional.of(Project.builder().id(1L).name("Ashok Grandeur").build()));
        when(purchaseOrderRepository.count()).thenReturn(15L);
        when(grnRepository.count()).thenReturn(12L);
        when(stockLedgerRepository.count()).thenReturn(84L);
        when(costActualLedgerRepository.count()).thenReturn(56L);
        when(storageService.getStorageProvider()).thenReturn("LOCAL");
        when(issueBlockerRepository.countByProjectIdAndStatus(1L, "OPEN")).thenReturn(0L);
        when(projectIssueRepository.countOverdueIssuesByProject(eq(1L), eq(IssueStatus.CLOSED), any(LocalDate.class))).thenReturn(0L);

        SystemHealthResponse health = workflowService.getSystemHealthDiagnostics(1L);

        assertNotNull(health);
        assertEquals("HEALTHY", health.getProcurementStockSyncStatus());
        assertEquals("HEALTHY", health.getStockCostSyncStatus());
        assertEquals("OPERATIONAL", health.getDocumentStorageStatus());
        assertEquals(98.5, health.getOverallHealthScore());
    }
}

