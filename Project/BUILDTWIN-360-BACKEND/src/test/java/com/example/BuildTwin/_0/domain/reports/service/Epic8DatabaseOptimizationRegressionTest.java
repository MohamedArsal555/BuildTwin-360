package com.example.BuildTwin._0.domain.reports.service;

import com.example.BuildTwin._0.domain.cost.model.CostActualLedger;
import com.example.BuildTwin._0.domain.cost.model.CostTransaction;
import com.example.BuildTwin._0.domain.documents.model.ProjectDocument;
import com.example.BuildTwin._0.domain.issues.model.IssueBlocker;
import com.example.BuildTwin._0.domain.issues.model.ProjectIssue;
import com.example.BuildTwin._0.domain.materials.model.StockLedger;
import com.example.BuildTwin._0.domain.procurement.model.Grn;
import com.example.BuildTwin._0.domain.procurement.model.PurchaseOrder;
import jakarta.persistence.Index;
import jakarta.persistence.Table;
import org.junit.jupiter.api.Test;

import java.util.Arrays;

import static org.junit.jupiter.api.Assertions.assertTrue;

public class Epic8DatabaseOptimizationRegressionTest {

    @Test
    void testStockLedgerEntity_CompositeIndexPresence() {
        Table table = StockLedger.class.getAnnotation(Table.class);
        boolean found = Arrays.stream(table.indexes())
                .anyMatch(idx -> "idx_stock_proj_date".equals(idx.name()) && idx.columnList().contains("project_id"));
        assertTrue(found, "StockLedger must have idx_stock_proj_date composite index");
    }

    @Test
    void testCostTransactionEntity_CompositeIndexPresence() {
        Table table = CostTransaction.class.getAnnotation(Table.class);
        boolean found = Arrays.stream(table.indexes())
                .anyMatch(idx -> "idx_cost_proj_code".equals(idx.name()) && idx.columnList().contains("project_id"));
        assertTrue(found, "CostTransaction must have idx_cost_proj_code composite index");
    }

    @Test
    void testCostActualLedgerEntity_CompositeIndexPresence() {
        Table table = CostActualLedger.class.getAnnotation(Table.class);
        boolean found = Arrays.stream(table.indexes())
                .anyMatch(idx -> "idx_cost_proj_code".equals(idx.name()) && idx.columnList().contains("project_id"));
        assertTrue(found, "CostActualLedger must have idx_cost_proj_code composite index");
    }

    @Test
    void testProjectIssueEntity_CompositeIndexPresence() {
        Table table = ProjectIssue.class.getAnnotation(Table.class);
        boolean found = Arrays.stream(table.indexes())
                .anyMatch(idx -> "idx_issues_proj_status".equals(idx.name()) && idx.columnList().contains("project_id"));
        assertTrue(found, "ProjectIssue must have idx_issues_proj_status composite index");
    }

    @Test
    void testIssueBlockerEntity_CompositeIndexPresence() {
        Table table = IssueBlocker.class.getAnnotation(Table.class);
        boolean found = Arrays.stream(table.indexes())
                .anyMatch(idx -> "idx_issues_proj_status".equals(idx.name()) && idx.columnList().contains("project_id"));
        assertTrue(found, "IssueBlocker must have idx_issues_proj_status composite index");
    }

    @Test
    void testGrnEntity_CompositeIndexPresence() {
        Table table = Grn.class.getAnnotation(Table.class);
        boolean found = Arrays.stream(table.indexes())
                .anyMatch(idx -> "idx_grn_po_proj".equals(idx.name()) && idx.columnList().contains("po_id"));
        assertTrue(found, "Grn must have idx_grn_po_proj composite index");
    }

    @Test
    void testPurchaseOrderEntity_CompositeIndexPresence() {
        Table table = PurchaseOrder.class.getAnnotation(Table.class);
        boolean found = Arrays.stream(table.indexes())
                .anyMatch(idx -> "idx_po_proj_status".equals(idx.name()) && idx.columnList().contains("project_id"));
        assertTrue(found, "PurchaseOrder must have idx_po_proj_status composite index");
    }

    @Test
    void testProjectDocumentEntity_CompositeIndexPresence() {
        Table table = ProjectDocument.class.getAnnotation(Table.class);
        boolean found = Arrays.stream(table.indexes())
                .anyMatch(idx -> "idx_doc_proj_cat".equals(idx.name()) && idx.columnList().contains("project_id"));
        assertTrue(found, "ProjectDocument must have idx_doc_proj_cat composite index");
    }
}

