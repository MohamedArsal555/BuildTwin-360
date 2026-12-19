package com.example.BuildTwin._0.domain.storage.service.impl;

import com.example.BuildTwin._0.domain.storage.dto.FileUploadResponse;
import com.example.BuildTwin._0.domain.storage.dto.PresignedUploadRequest;
import com.example.BuildTwin._0.domain.storage.dto.PresignedUrlResponse;
import com.example.BuildTwin._0.domain.storage.service.StorageService;
import com.example.BuildTwin._0.domain.storage.util.FileValidationUtil;
import com.example.BuildTwin._0.exception.BadRequestException;
import com.example.BuildTwin._0.exception.ResourceNotFoundException;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.io.File;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

@Slf4j
@Service
public class LocalStorageServiceImpl implements StorageService {

    @Value("${app.storage.provider:LOCAL}")
    private String storageProvider;

    @Value("${app.storage.local-upload-dir:./uploads}")
    private String uploadBaseDir;

    @Value("${app.storage.max-file-size-mb:25}")
    private long maxFileSizeMb;

    @Value("${jwt.secret.key:8C9D0E1F2A3B4C5D6E7F8A9B0C1D2E3F4A5B6C7D8E9F0A1B2C3D4E5F6A7B8C9D}")
    private String signingSecret;

    @Value("${app.storage.s3.endpoint:http://localhost:9000}")
    private String s3Endpoint;

    @Value("${app.storage.s3.bucket:buildtwin360-documents}")
    private String s3Bucket;

    @Override
    public FileUploadResponse uploadFile(MultipartFile file, String category, Long projectId) {
        FileValidationUtil.validateFile(file, maxFileSizeMb);

        String cleanCategory = (category != null && !category.isBlank())
                ? category.trim().toUpperCase().replaceAll("[^A-Z0-9_-]", "")
                : "GENERAL";
        Long projId = (projectId != null) ? projectId : 0L;

        String originalName = file.getOriginalFilename();
        String sanitized = FileValidationUtil.sanitizeFileName(originalName);
        String uuid = UUID.randomUUID().toString().substring(0, 8);
        String storedFileName = uuid + "-" + sanitized;

        // Structure: uploads/{category}/{projectId}/{uuid}-{sanitized}
        String fileKey = cleanCategory + "/" + projId + "/" + storedFileName;

        Path targetDir = Paths.get(uploadBaseDir, cleanCategory, String.valueOf(projId));
        try {
            Files.createDirectories(targetDir);
            Path targetPath = targetDir.resolve(storedFileName);
            Files.copy(file.getInputStream(), targetPath, StandardCopyOption.REPLACE_EXISTING);
            log.info("Saved file locally: {} (size: {} bytes)", targetPath.toAbsolutePath(), file.getSize());
        } catch (IOException e) {
            log.error("Failed to store file: {}", fileKey, e);
            throw new RuntimeException("Could not store file: " + e.getMessage(), e);
        }

        String fileUrl = "/api/v1/storage/download/" + fileKey;

        return FileUploadResponse.builder()
                .fileKey(fileKey)
                .fileUrl(fileUrl)
                .fileName(originalName)
                .fileSizeBytes(file.getSize())
                .contentType(file.getContentType())
                .storageProvider(getStorageProvider())
                .uploadedAt(LocalDateTime.now())
                .build();
    }

    @Override
    public PresignedUrlResponse generatePresignedUploadUrl(PresignedUploadRequest request) {
        FileValidationUtil.validateFileNameSecurity(request.getFileName());

        String cleanCategory = (request.getCategory() != null && !request.getCategory().isBlank())
                ? request.getCategory().trim().toUpperCase().replaceAll("[^A-Z0-9_-]", "")
                : "GENERAL";
        Long projId = (request.getProjectId() != null) ? request.getProjectId() : 0L;

        String sanitized = FileValidationUtil.sanitizeFileName(request.getFileName());
        String uuid = UUID.randomUUID().toString().substring(0, 8);
        String fileKey = cleanCategory + "/" + projId + "/" + uuid + "-" + sanitized;

        int expMinutes = (request.getExpirationMinutes() > 0) ? request.getExpirationMinutes() : 15;
        long expiresAtEpoch = Instant.now().getEpochSecond() + (expMinutes * 60L);
        String signature = generateHmacSignature(fileKey, expiresAtEpoch);

        String presignedUrl = "/api/v1/storage/upload?key=" + fileKey + "&expires=" + expiresAtEpoch + "&signature=" + signature;

        Map<String, String> headers = new HashMap<>();
        headers.put("Content-Type", request.getContentType() != null ? request.getContentType() : "application/octet-stream");
        headers.put("X-BuildTwin-Storage", getStorageProvider());

        return PresignedUrlResponse.builder()
                .presignedUrl(presignedUrl)
                .fileKey(fileKey)
                .httpMethod("POST")
                .storageProvider(getStorageProvider())
                .expiresAt(LocalDateTime.ofInstant(Instant.ofEpochSecond(expiresAtEpoch), ZoneId.systemDefault()))
                .expiresInSeconds(expMinutes * 60L)
                .requiredHeaders(headers)
                .build();
    }

    @Override
    public PresignedUrlResponse generatePresignedDownloadUrl(String fileKey, int expirationMinutes) {
        if (fileKey == null || fileKey.isBlank()) {
            throw new BadRequestException("File key is required");
        }

        int expMinutes = (expirationMinutes > 0) ? expirationMinutes : 30;
        long expiresAtEpoch = Instant.now().getEpochSecond() + (expMinutes * 60L);
        String signature = generateHmacSignature(fileKey, expiresAtEpoch);

        String presignedUrl = "/api/v1/storage/download/" + fileKey + "?expires=" + expiresAtEpoch + "&signature=" + signature;

        return PresignedUrlResponse.builder()
                .presignedUrl(presignedUrl)
                .fileKey(fileKey)
                .httpMethod("GET")
                .storageProvider(getStorageProvider())
                .expiresAt(LocalDateTime.ofInstant(Instant.ofEpochSecond(expiresAtEpoch), ZoneId.systemDefault()))
                .expiresInSeconds(expMinutes * 60L)
                .build();
    }

    @Override
    public byte[] downloadFile(String fileKey) {
        Path filePath = resolveFilePath(fileKey);
        if (!Files.exists(filePath)) {
            throw new ResourceNotFoundException("File not found with key: " + fileKey);
        }
        try {
            return Files.readAllBytes(filePath);
        } catch (IOException e) {
            log.error("Failed to read file from storage: {}", fileKey, e);
            throw new RuntimeException("Could not read file: " + e.getMessage(), e);
        }
    }

    @Override
    public String getContentType(String fileKey) {
        Path filePath = resolveFilePath(fileKey);
        try {
            String probe = Files.probeContentType(filePath);
            if (probe != null) {
                return probe;
            }
        } catch (IOException ignored) {
        }

        String ext = FileValidationUtil.getFileExtension(fileKey);
        switch (ext) {
            case "jpg":
            case "jpeg":
                return "image/jpeg";
            case "png":
                return "image/png";
            case "webp":
                return "image/webp";
            case "gif":
                return "image/gif";
            case "svg":
                return "image/svg+xml";
            case "pdf":
                return "application/pdf";
            case "doc":
                return "application/msword";
            case "docx":
                return "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
            case "xls":
                return "application/vnd.ms-excel";
            case "xlsx":
                return "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
            case "csv":
                return "text/csv";
            case "dwg":
                return "image/vnd.dwg";
            default:
                return "application/octet-stream";
        }
    }

    @Override
    public boolean deleteFile(String fileKey) {
        Path filePath = resolveFilePath(fileKey);
        try {
            return Files.deleteIfExists(filePath);
        } catch (IOException e) {
            log.error("Failed to delete file: {}", fileKey, e);
            return false;
        }
    }

    @Override
    public boolean verifySignature(String key, long expires, String signature) {
        if (key == null || signature == null) {
            return false;
        }
        long now = Instant.now().getEpochSecond();
        if (expires < now) {
            log.warn("Presigned URL expired at {} (current: {})", expires, now);
            return false;
        }
        String expected = generateHmacSignature(key, expires);
        return expected.equalsIgnoreCase(signature);
    }

    @Override
    public String getStorageProvider() {
        return (storageProvider != null && !storageProvider.isBlank()) ? storageProvider.toUpperCase() : "LOCAL";
    }

    private Path resolveFilePath(String fileKey) {
        if (fileKey == null || fileKey.isBlank() || fileKey.contains("..")) {
            throw new BadRequestException("Invalid file key: " + fileKey);
        }
        return Paths.get(uploadBaseDir, fileKey).normalize();
    }

    private String generateHmacSignature(String key, long expires) {
        try {
            String data = key + ":" + expires;
            Mac sha256Hmac = Mac.getInstance("HmacSHA256");
            SecretKeySpec secretKey = new SecretKeySpec(signingSecret.getBytes(StandardCharsets.UTF_8), "HmacSHA256");
            sha256Hmac.init(secretKey);
            byte[] hash = sha256Hmac.doFinal(data.getBytes(StandardCharsets.UTF_8));
            StringBuilder hexString = new StringBuilder();
            for (byte b : hash) {
                String hex = Integer.toHexString(0xff & b);
                if (hex.length() == 1) hexString.append('0');
                hexString.append(hex);
            }
            return hexString.toString();
        } catch (Exception e) {
            throw new RuntimeException("Failed to calculate HMAC signature: " + e.getMessage(), e);
        }
    }
}

