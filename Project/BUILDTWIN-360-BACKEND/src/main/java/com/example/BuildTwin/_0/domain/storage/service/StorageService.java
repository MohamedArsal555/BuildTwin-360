package com.example.BuildTwin._0.domain.storage.service;

import com.example.BuildTwin._0.domain.storage.dto.FileUploadResponse;
import com.example.BuildTwin._0.domain.storage.dto.PresignedUploadRequest;
import com.example.BuildTwin._0.domain.storage.dto.PresignedUrlResponse;
import org.springframework.web.multipart.MultipartFile;

public interface StorageService {

    FileUploadResponse uploadFile(MultipartFile file, String category, Long projectId);

    PresignedUrlResponse generatePresignedUploadUrl(PresignedUploadRequest request);

    PresignedUrlResponse generatePresignedDownloadUrl(String fileKey, int expirationMinutes);

    byte[] downloadFile(String fileKey);

    String getContentType(String fileKey);

    boolean deleteFile(String fileKey);

    boolean verifySignature(String key, long expires, String signature);

    String getStorageProvider();
}

