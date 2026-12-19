package com.example.BuildTwin._0.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/v1")
@Tag(name = "0. System Health", description = "Health check and liveness probe for frontend Topbar and monitoring")
public class HealthController {

    @GetMapping("/health")
    @Operation(summary = "Liveness probe", description = "Instant lightweight health check for frontend connection pill")
    public ResponseEntity<Map<String, Object>> health() {
        return ResponseEntity.ok(Map.of(
                "status", "UP",
                "service", "BuildTwin-360 Backend",
                "database", "PostgreSQL",
                "timestamp", System.currentTimeMillis()
        ));
    }
}

