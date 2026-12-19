package com.example.BuildTwin._0.dto.audit;

import com.fasterxml.jackson.annotation.JsonAlias;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Schema(description = "Manual Audit Log Event Creation Request")
public class AuditLogCreateRequest {

    @JsonAlias("user")
    @Size(max = 120, message = "Username must not exceed 120 characters")
    @Schema(description = "Actor username (defaults to authenticated user if omitted)", example = "admin")
    private String username;

    @NotBlank(message = "Action code is required")
    @Size(max = 120, message = "Action code must not exceed 120 characters")
    @Schema(description = "Business or audit action code", example = "SITE_AUDIT")
    private String action;

    @NotBlank(message = "Entity type is required")
    @Size(max = 120, message = "Entity type must not exceed 120 characters")
    @Schema(description = "Target entity type", example = "DPR_HEADER")
    private String entityType;

    @Size(max = 120, message = "Entity ID must not exceed 120 characters")
    @Schema(description = "Target entity identifier", example = "105")
    private String entityId;

    @Size(max = 2000, message = "Details must not exceed 2000 characters")
    @Schema(description = "Audit observation or event details", example = "Verified slab reinforcement sign-off")
    private String details;
}
