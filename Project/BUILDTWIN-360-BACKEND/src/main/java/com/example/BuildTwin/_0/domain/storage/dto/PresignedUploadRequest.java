package com.example.BuildTwin._0.domain.storage.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Schema(description = "Request payload to generate a presigned direct upload URL")
public class PresignedUploadRequest {

    @NotBlank(message = "File name is required")
    @Schema(description = "Target file name", example = "challan_991.pdf")
    private String fileName;

    @NotBlank(message = "Content type is required")
    @Schema(description = "Target MIME type", example = "application/pdf")
    private String contentType;

    @NotBlank(message = "Storage category is required")
    @Schema(description = "Storage domain category (DEFECTS, GRN_PROOF, DRAWING, etc.)", example = "GRN_PROOF")
    private String category;

    @NotNull(message = "Project ID is required")
    @Schema(description = "Associated Project ID", example = "1")
    private Long projectId;

    @Builder.Default
    @Schema(description = "URL expiration duration in minutes", example = "15")
    private int expirationMinutes = 15;
}

