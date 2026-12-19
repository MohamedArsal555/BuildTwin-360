package com.example.BuildTwin._0.domain.storage.service;

import com.example.BuildTwin._0.domain.storage.dto.FileUploadResponse;
import com.example.BuildTwin._0.domain.storage.dto.PresignedUploadRequest;
import com.example.BuildTwin._0.domain.storage.dto.PresignedUrlResponse;
import com.example.BuildTwin._0.domain.storage.service.impl.LocalStorageServiceImpl;
import com.example.BuildTwin._0.exception.BadRequestException;
import com.example.BuildTwin._0.exception.ResourceNotFoundException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.util.ReflectionTestUtils;

import java.io.File;
import java.nio.charset.StandardCharsets;
import java.nio.file.Path;

import static org.junit.jupiter.api.Assertions.*;

public class StorageServiceTest {

    private LocalStorageServiceImpl storageService;

    @TempDir
    Path tempUploadDir;

    @BeforeEach
    void setUp() {
        storageService = new LocalStorageServiceImpl();
        ReflectionTestUtils.setField(storageService, "storageProvider", "LOCAL");
        ReflectionTestUtils.setField(storageService, "uploadBaseDir", tempUploadDir.toString());
        ReflectionTestUtils.setField(storageService, "maxFileSizeMb", 25L);
        ReflectionTestUtils.setField(storageService, "signingSecret", "TEST_SECRET_KEY_12345678901234567890");
    }

    @Test
    void testUploadFile_Success() {
        MockMultipartFile file = new MockMultipartFile(
                "file", "crack_c4.jpg", "image/jpeg", "image-bytes".getBytes(StandardCharsets.UTF_8));

        FileUploadResponse response = storageService.uploadFile(file, "DEFECTS", 1L);

        assertNotNull(response);
        assertNotNull(response.getFileKey());
        assertTrue(response.getFileKey().startsWith("DEFECTS/1/"));
        assertTrue(response.getFileKey().endsWith("-crack_c4.jpg"));
        assertEquals("crack_c4.jpg", response.getFileName());
        assertEquals("image/jpeg", response.getContentType());
        assertEquals("LOCAL", response.getStorageProvider());
    }

    @Test
    void testUploadFile_NullOrEmptyFile_ThrowsBadRequestException() {
        MockMultipartFile emptyFile = new MockMultipartFile("file", "test.jpg", "image/jpeg", new byte[0]);
        assertThrows(BadRequestException.class, () -> storageService.uploadFile(emptyFile, "DEFECTS", 1L));
        assertThrows(BadRequestException.class, () -> storageService.uploadFile(null, "DEFECTS", 1L));
    }

    @Test
    void testUploadFile_InvalidMimeType_ThrowsBadRequestException() {
        MockMultipartFile file = new MockMultipartFile(
                "file", "script.py", "text/x-python", "print('hello')".getBytes(StandardCharsets.UTF_8));
        assertThrows(BadRequestException.class, () -> storageService.uploadFile(file, "DEFECTS", 1L));
    }

    @Test
    void testUploadFile_DangerousExtension_ThrowsBadRequestException() {
        MockMultipartFile file = new MockMultipartFile(
                "file", "malware.exe", "application/octet-stream", "bad".getBytes(StandardCharsets.UTF_8));
        assertThrows(BadRequestException.class, () -> storageService.uploadFile(file, "DEFECTS", 1L));
    }

    @Test
    void testUploadFile_ExceedsFileSize_ThrowsBadRequestException() {
        ReflectionTestUtils.setField(storageService, "maxFileSizeMb", 1L); // 1 MB limit
        byte[] bigContent = new byte[2 * 1024 * 1024]; // 2 MB
        MockMultipartFile file = new MockMultipartFile("file", "large_drawing.dwg", "application/octet-stream", bigContent);
        assertThrows(BadRequestException.class, () -> storageService.uploadFile(file, "DRAWING", 1L));
    }

    @Test
    void testUploadFile_PathTraversal_ThrowsBadRequestException() {
        MockMultipartFile file = new MockMultipartFile(
                "file", "../etc/passwd", "image/jpeg", "fake".getBytes(StandardCharsets.UTF_8));
        assertThrows(BadRequestException.class, () -> storageService.uploadFile(file, "DEFECTS", 1L));
    }

    @Test
    void testGeneratePresignedUploadUrl_Success() {
        PresignedUploadRequest request = PresignedUploadRequest.builder()
                .fileName("challan_991.pdf")
                .contentType("application/pdf")
                .category("GRN_PROOF")
                .projectId(1L)
                .expirationMinutes(15)
                .build();

        PresignedUrlResponse response = storageService.generatePresignedUploadUrl(request);

        assertNotNull(response);
        assertNotNull(response.getPresignedUrl());
        assertTrue(response.getPresignedUrl().contains("signature="));
        assertEquals("POST", response.getHttpMethod());
        assertEquals(900L, response.getExpiresInSeconds());
        assertEquals("LOCAL", response.getStorageProvider());
    }

    @Test
    void testGeneratePresignedDownloadUrl_Success() {
        PresignedUrlResponse response = storageService.generatePresignedDownloadUrl("DEFECTS/1/crack.jpg", 30);

        assertNotNull(response);
        assertNotNull(response.getPresignedUrl());
        assertTrue(response.getPresignedUrl().startsWith("/api/v1/storage/download/DEFECTS/1/crack.jpg"));
        assertTrue(response.getPresignedUrl().contains("expires="));
        assertTrue(response.getPresignedUrl().contains("signature="));
        assertEquals("GET", response.getHttpMethod());
    }

    @Test
    void testDownloadFile_Success() {
        MockMultipartFile file = new MockMultipartFile(
                "file", "proof.png", "image/png", "sample-binary-png-data".getBytes(StandardCharsets.UTF_8));
        FileUploadResponse uploaded = storageService.uploadFile(file, "DEFECTS", 1L);

        byte[] downloaded = storageService.downloadFile(uploaded.getFileKey());

        assertNotNull(downloaded);
        assertEquals("sample-binary-png-data", new String(downloaded, StandardCharsets.UTF_8));
    }

    @Test
    void testDownloadFile_NotFound_ThrowsResourceNotFoundException() {
        assertThrows(ResourceNotFoundException.class, () -> storageService.downloadFile("DEFECTS/1/nonexistent.jpg"));
    }

    @Test
    void testVerifySignature_Valid() {
        long futureEpoch = System.currentTimeMillis() / 1000 + 3600;
        PresignedUrlResponse urlRes = storageService.generatePresignedDownloadUrl("DEFECTS/1/test.jpg", 60);

        String url = urlRes.getPresignedUrl();
        String signature = url.substring(url.indexOf("signature=") + 10);
        String expiresStr = url.substring(url.indexOf("expires=") + 8, url.indexOf("&signature="));
        long expires = Long.parseLong(expiresStr);

        boolean valid = storageService.verifySignature("DEFECTS/1/test.jpg", expires, signature);
        assertTrue(valid);
    }

    @Test
    void testVerifySignature_ExpiredOrInvalid() {
        long pastEpoch = System.currentTimeMillis() / 1000 - 100; // in the past
        boolean valid = storageService.verifySignature("DEFECTS/1/test.jpg", pastEpoch, "invalid-sig");
        assertFalse(valid);
    }

    @Test
    void testGetContentType_VariousExtensions() {
        assertEquals("image/jpeg", storageService.getContentType("DEFECTS/1/file.jpg"));
        assertEquals("image/png", storageService.getContentType("DEFECTS/1/file.png"));
        assertEquals("application/pdf", storageService.getContentType("DOCS/1/file.pdf"));
        assertEquals("image/vnd.dwg", storageService.getContentType("DRAWING/1/file.dwg"));
        assertEquals("application/octet-stream", storageService.getContentType("MISC/1/file.unknown"));
    }
}

