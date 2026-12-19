package com.example.BuildTwin._0.domain.integration.service;

import com.example.BuildTwin._0.domain.integration.dto.*;

public interface CrossModuleWorkflowService {

    SupplyChainFinanceResponse executeSupplyChainFinanceWorkflow(SupplyChainFinanceRequest request);

    SiteObstacleAlertResponse executeSiteObstacleAlertWorkflow(SiteObstacleAlertRequest request);

    OverdueSlaScanResponse scanAndEscalateOverdueSla(Long projectId);

    SystemHealthResponse getSystemHealthDiagnostics(Long projectId);
}

