package com.example.BuildTwin._0.controller;

import com.example.BuildTwin._0.domain.documents.model.ProjectDocument;
import com.example.BuildTwin._0.domain.documents.repository.ProjectDocumentRepository;
import com.example.BuildTwin._0.domain.issues.model.ProjectIssue;
import com.example.BuildTwin._0.domain.issues.repository.ProjectIssueRepository;
import com.example.BuildTwin._0.domain.procurement.model.Grn;
import com.example.BuildTwin._0.domain.procurement.repository.GrnRepository;
import com.example.BuildTwin._0.domain.storage.dto.FileUploadResponse;
import com.example.BuildTwin._0.domain.storage.dto.PresignedUploadRequest;
import com.example.BuildTwin._0.domain.storage.dto.PresignedUrlResponse;
import com.example.BuildTwin._0.domain.storage.service.StorageService;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.time.LocalDateTime;
import java.util.Optional;

import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

public class StorageControllerTest {

    private MockMvc mockMvc;

    private StorageService storageService;
    private ProjectIssueRepository projectIssueRepository;
    private GrnRepository grnRepository;
    private ProjectDocumentRepository projectDocumentRepository;

    private StorageController storageController;

    private ObjectMapper objectMapper = new ObjectMapper();

    @BeforeEach
    void setUp() {
        storageService = Mockito.mock(StorageService.class);
        projectIssueRepository = Mockito.mock(ProjectIssueRepository.class);
        grnRepository = Mockito.mock(GrnRepository.class);
        projectDocumentRepository = Mockito.mock(ProjectDocumentRepository.class);

        storageController = new StorageController(
                storageService,
                projectIssueRepository,
                grnRepository,
                projectDocumentRepository
        );

        mockMvc = MockMvcBuilders.standaloneSetup(storageController).build();
    }

    @Test
    void testUploadFile_Success() throws Exception {
        MockMultipartFile file = new MockMultipartFile("file", "crack.jpg", "image/jpeg", "bytes".getBytes());
        FileUploadResponse response = FileUploadResponse.builder()
                .fileKey("DEFECTS/1/uuid-crack.jpg")
                .fileUrl("/api/v1/storage/download/DEFECTS/1/uuid-crack.jpg")
                .fileName("crack.jpg")
                .fileSizeBytes(5L)
                .contentType("image/jpeg")
                .storageProvider("LOCAL")
                .uploadedAt(LocalDateTime.now())
                .build();

        when(storageService.uploadFile(any(), eq("DEFECTS"), eq(1L))).thenReturn(response);

        mockMvc.perform(multipart("/api/v1/storage/upload")
                        .file(file)
                        .param("category", "DEFECTS")
                        .param("projectId", "1"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.fileKey").value("DEFECTS/1/uuid-crack.jpg"));
    }

    @Test
    void testGeneratePresignedUploadUrl_Success() throws Exception {
        PresignedUploadRequest request = PresignedUploadRequest.builder()
                .fileName("challan_991.pdf")
                .contentType("application/pdf")
                .category("GRN_PROOF")
                .projectId(1L)
                .expirationMinutes(15)
                .build();

        PresignedUrlResponse response = PresignedUrlResponse.builder()
                .presignedUrl("/api/v1/storage/upload?key=GRN_PROOF/1/challan.pdf&signature=abc")
                .fileKey("GRN_PROOF/1/challan.pdf")
                .httpMethod("POST")
                .storageProvider("LOCAL")
                .expiresInSeconds(900)
                .build();

        when(storageService.generatePresignedUploadUrl(any())).thenReturn(response);

        mockMvc.perform(post("/api/v1/storage/presigned-upload")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.httpMethod").value("POST"));
    }

    @Test
    void testGeneratePresignedDownloadUrl_Success() throws Exception {
        PresignedUrlResponse response = PresignedUrlResponse.builder()
                .presignedUrl("/api/v1/storage/download/DEFECTS/1/crack.jpg?expires=123&signature=abc")
                .fileKey("DEFECTS/1/crack.jpg")
                .httpMethod("GET")
                .storageProvider("LOCAL")
                .expiresInSeconds(1800)
                .build();

        when(storageService.generatePresignedDownloadUrl(eq("DEFECTS/1/crack.jpg"), eq(30))).thenReturn(response);

        mockMvc.perform(get("/api/v1/storage/presigned-download")
                        .param("key", "DEFECTS/1/crack.jpg")
                        .param("expirationMinutes", "30"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.httpMethod").value("GET"));
    }

    @Test
    void testDownloadFileStream_Success() throws Exception {
        byte[] dummyBytes = "image-content".getBytes();
        when(storageService.downloadFile(eq("DEFECTS/1/crack.jpg"))).thenReturn(dummyBytes);
        when(storageService.getContentType(eq("DEFECTS/1/crack.jpg"))).thenReturn("image/jpeg");

        mockMvc.perform(get("/api/v1/storage/download/DEFECTS/1/crack.jpg"))
                .andExpect(status().isOk())
                .andExpect(header().string("Content-Type", "image/jpeg"))
                .andExpect(content().bytes(dummyBytes));
    }

    @Test
    void testUploadIssuePhoto_Success() throws Exception {
        ProjectIssue issue = ProjectIssue.builder().id(1L).projectId(1L).title("Wall crack").build();
        when(projectIssueRepository.findById(1L)).thenReturn(Optional.of(issue));

        FileUploadResponse uploadResponse = FileUploadResponse.builder()
                .fileKey("DEFECTS/1/crack.jpg")
                .fileUrl("/download/crack.jpg")
                .build();
        when(storageService.uploadFile(any(), eq("DEFECTS"), eq(1L))).thenReturn(uploadResponse);

        MockMultipartFile file = new MockMultipartFile("file", "crack.jpg", "image/jpeg", "bytes".getBytes());

        mockMvc.perform(multipart("/api/v1/storage/issues/1/photo")
                        .file(file)
                        .param("photoType", "RESOLUTION"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.success").value(true));
    }

    @Test
    void testUploadGrnProof_Success() throws Exception {
        Grn grn = Grn.builder().id(5L).projectId(1L).dcNumber("DC-991").build();
        when(grnRepository.findById(5L)).thenReturn(Optional.of(grn));

        FileUploadResponse uploadResponse = FileUploadResponse.builder()
                .fileKey("GRN_PROOF/1/slip.pdf")
                .fileUrl("/download/slip.pdf")
                .build();
        when(storageService.uploadFile(any(), eq("GRN_PROOF"), eq(1L))).thenReturn(uploadResponse);

        MockMultipartFile file = new MockMultipartFile("file", "slip.pdf", "application/pdf", "bytes".getBytes());

        mockMvc.perform(multipart("/api/v1/storage/grn/5/proof")
                        .file(file))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.success").value(true));
    }
}

