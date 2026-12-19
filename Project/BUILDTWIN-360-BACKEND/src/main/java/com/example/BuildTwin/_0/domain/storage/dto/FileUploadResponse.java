package com.example.BuildTwin._0.domain.storage.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.*;

import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Schema(description = "Storage file upload confirmation response")
public class FileUploadResponse {

    @Schema(description = "Unique storage file key identifier", example = "DEFECTS/1/7d4e12a9-crack_c4.jpg")
    private String fileKey;

    @Schema(description = "Download/stream access URL", example = "/api/v1/storage/download/DEFECTS/1/7d4e12a9-crack_c4.jpg")
    private String fileUrl;

    @Schema(description = "Original sanitized file name", example = "crack_c4.jpg")
    private String fileName;

    @Schema(description = "File size in bytes", example = "2048576")
    private long fileSizeBytes;

    @Schema(description = "MIME Content Type", example = "image/jpeg")
    private String contentType;

    @Schema(description = "Active storage provider (LOCAL, S3, MINIO)", example = "LOCAL")
    private String storageProvider;

    @Schema(description = "Timestamp when the file was written to storage")
    private LocalDateTime uploadedAt;
}

