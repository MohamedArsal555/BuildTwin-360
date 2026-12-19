package com.example.BuildTwin._0.domain.materials.repository;

import com.example.BuildTwin._0.domain.materials.enums.StockTransactionType;
import com.example.BuildTwin._0.domain.materials.model.StockLedger;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface StockLedgerRepository extends JpaRepository<StockLedger, Long> {

    @Query("SELECT s FROM StockLedger s LEFT JOIN FETCH s.material WHERE s.material.id = :materialId")
    List<StockLedger> findByMaterialId(@Param("materialId") Long materialId);

    @Query("SELECT s FROM StockLedger s LEFT JOIN FETCH s.material WHERE s.material.id = :materialId ORDER BY s.timestamp ASC")
    List<StockLedger> findByMaterialIdOrderByTimestampAsc(@Param("materialId") Long materialId);

    @Query("SELECT s FROM StockLedger s LEFT JOIN FETCH s.material WHERE s.material.id = :materialId AND s.timestamp BETWEEN :start AND :end ORDER BY s.timestamp ASC")
    List<StockLedger> findByMaterialIdAndTimestampBetweenOrderByTimestampAsc(@Param("materialId") Long materialId, @Param("start") LocalDateTime start, @Param("end") LocalDateTime end);

    @Query("SELECT s FROM StockLedger s LEFT JOIN FETCH s.material WHERE s.material.id = :materialId AND s.projectId = :projectId ORDER BY s.timestamp ASC")
    List<StockLedger> findByMaterialIdAndProjectIdOrderByTimestampAsc(@Param("materialId") Long materialId, @Param("projectId") Long projectId);

    @Query("SELECT s FROM StockLedger s LEFT JOIN FETCH s.material WHERE s.material.id = :materialId AND s.projectId = :projectId AND s.timestamp BETWEEN :start AND :end ORDER BY s.timestamp ASC")
    List<StockLedger> findByMaterialIdAndProjectIdAndTimestampBetweenOrderByTimestampAsc(@Param("materialId") Long materialId, @Param("projectId") Long projectId, @Param("start") LocalDateTime start, @Param("end") LocalDateTime end);

    @org.springframework.data.jpa.repository.EntityGraph(attributePaths = {"material"})
    @Query("SELECT s FROM StockLedger s LEFT JOIN FETCH s.material WHERE s.projectId = :projectId ORDER BY s.timestamp DESC")
    List<StockLedger> findByProjectId(@Param("projectId") Long projectId);

    @Query("SELECT s FROM StockLedger s LEFT JOIN FETCH s.material WHERE s.activityId = :activityId ORDER BY s.timestamp DESC")
    List<StockLedger> findByActivityId(@Param("activityId") Long activityId);

    @Query("SELECT s FROM StockLedger s LEFT JOIN FETCH s.material WHERE s.material.id = :materialId AND s.projectId = :projectId")
    List<StockLedger> findByMaterialIdAndProjectId(@Param("materialId") Long materialId, @Param("projectId") Long projectId);

    @Query("SELECT s FROM StockLedger s LEFT JOIN FETCH s.material WHERE s.projectId = :projectId AND s.timestamp BETWEEN :start AND :end ORDER BY s.timestamp DESC")
    List<StockLedger> findByProjectIdAndTimestampBetween(@Param("projectId") Long projectId, @Param("start") LocalDateTime start, @Param("end") LocalDateTime end);

    @Query("SELECT MAX(s.timestamp) FROM StockLedger s WHERE s.material.id = :materialId")
    java.util.Optional<LocalDateTime> findLatestTimestampByMaterialId(@Param("materialId") Long materialId);

    @Query("SELECT SUM(s.quantity) FROM StockLedger s WHERE s.material.id = :materialId AND s.projectId = :projectId AND s.transactionType = :txnType")
    BigDecimal getTotalQuantityByType(@Param("materialId") Long materialId, @Param("projectId") Long projectId, @Param("txnType") StockTransactionType txnType);

    @Query("SELECT COALESCE(SUM(s.quantity * s.unitPrice), 0) FROM StockLedger s WHERE s.projectId = :projectId AND s.transactionType = 'CONSUMPTION'")
    BigDecimal getTotalMaterialConsumptionCostByProjectId(@Param("projectId") Long projectId);

    @Query("SELECT COUNT(DISTINCT s.material.id) FROM StockLedger s WHERE s.projectId = :projectId")
    long countDistinctMaterialsByProjectId(@Param("projectId") Long projectId);

    @Query("SELECT DISTINCT s.material FROM StockLedger s WHERE s.projectId = :projectId")
    List<com.example.BuildTwin._0.domain.materials.model.Material> findDistinctMaterialsByProjectId(@Param("projectId") Long projectId);
}
