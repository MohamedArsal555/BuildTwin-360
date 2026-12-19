package com.example.BuildTwin._0.domain.integration.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.*;

import java.time.LocalDate;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Schema(description = "Site Obstacle / Critical Blocker Escalation Request")
public class SiteObstacleAlertRequest {

    @NotNull(message = "Project ID is required")
    @Schema(description = "Associated Project ID", example = "1")
    private Long projectId;

    @NotBlank(message = "Title is required")
    @Schema(description = "Impediment or Blocker Title", example = "Tower Crane winch stall")
    private String title;

    @Builder.Default
    @Schema(description = "Issue type (BLOCKER, NCR, SNAG, RISK)", example = "BLOCKER")
    private String issueType = "BLOCKER";

    @Builder.Default
    @Schema(description = "Severity (CRITICAL, HIGH, MEDIUM, LOW)", example = "CRITICAL")
    private String severity = "CRITICAL";

    @Schema(description = "Target SLA resolution date (defaults to tomorrow if null)")
    private LocalDate targetResolutionDate;

    @Schema(description = "Description of obstacle", example = "Tower Crane #2 winch motor failure halting slab casting.")
    private String description;

    @Schema(description = "WBS Activity ID blocked", example = "10")
    private Long wbsActivityId;

    @Builder.Default
    @Schema(description = "Force dispatch alerts even if duplicate exists", example = "true")
    private boolean forceDispatch = true;
}

