package com.example.BuildTwin._0.domain.storage.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.*;

import java.time.LocalDateTime;
import java.util.Map;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Schema(description = "Presigned URL access response with expiry and security headers")
public class PresignedUrlResponse {

    @Schema(description = "Presigned URL for direct upload or download", example = "/api/v1/storage/upload?key=...&signature=...")
    private String presignedUrl;

    @Schema(description = "Storage file key", example = "GRN_PROOF/1/7d4e12a9-vendor_delivery_challan.pdf")
    private String fileKey;

    @Schema(description = "Target HTTP method (GET or POST/PUT)", example = "POST")
    private String httpMethod;

    @Schema(description = "Underlying storage provider", example = "LOCAL")
    private String storageProvider;

    @Schema(description = "Expiration timestamp")
    private LocalDateTime expiresAt;

    @Schema(description = "Expiration lifetime in seconds", example = "900")
    private long expiresInSeconds;

    @Schema(description = "Required HTTP headers for the presigned request")
    private Map<String, String> requiredHeaders;
}

