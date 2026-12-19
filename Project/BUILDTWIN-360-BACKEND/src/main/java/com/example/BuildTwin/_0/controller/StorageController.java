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
import com.example.BuildTwin._0.dto.ApiResponse;
import com.example.BuildTwin._0.exception.ResourceNotFoundException;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.*;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

@Slf4j
@RestController
@RequestMapping("/api/v1/storage")
@RequiredArgsConstructor
@Tag(name = "16. Cloud Storage & Presigned URLs", description = "Multi-provider file storage (AWS S3, MinIO, Local fallback), direct presigned URLs, defect photos, and proof attachments (Epic 8)")
public class StorageController {

    private final StorageService storageService;
    private final ProjectIssueRepository projectIssueRepository;
    private final GrnRepository grnRepository;
    private final ProjectDocumentRepository projectDocumentRepository;

    @PostMapping(value = "/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasAnyRole('ADMIN', 'SITE_ENGINEER', 'PROCUREMENT_STORE', 'QUALITY_ENGINEER', 'SITE_SUPERVISOR', 'PROJECT_MANAGER')")
    @Operation(summary = "Multipart File Upload (Epic 8.1)", description = "Uploads file with strict MIME type and file size validation.", security = @SecurityRequirement(name = "BearerAuth"))
    public ResponseEntity<ApiResponse<FileUploadResponse>> uploadFile(
            @RequestParam("file") MultipartFile file,
            @RequestParam(value = "category", defaultValue = "GENERAL") String category,
            @RequestParam(value = "projectId", defaultValue = "1") Long projectId) {

        FileUploadResponse response = storageService.uploadFile(file, category, projectId);
        return new ResponseEntity<>(ApiResponse.created(response, "File uploaded successfully"), HttpStatus.CREATED);
    }

    @PostMapping("/presigned-upload")
    @PreAuthorize("hasAnyRole('ADMIN', 'PROJECT_MANAGER', 'SITE_ENGINEER', 'PROCUREMENT_STORE', 'QUALITY_ENGINEER')")
    @Operation(summary = "Generate Presigned Direct Upload URL (Epic 8.2)", description = "Generates a time-bounded direct upload URL with cryptographic HMAC-SHA256 signature.", security = @SecurityRequirement(name = "BearerAuth"))
    public ResponseEntity<ApiResponse<PresignedUrlResponse>> generatePresignedUploadUrl(
            @Valid @RequestBody PresignedUploadRequest request) {

        PresignedUrlResponse response = storageService.generatePresignedUploadUrl(request);
        return ResponseEntity.ok(ApiResponse.success(response, "Presigned upload URL generated successfully"));
    }

    @GetMapping("/presigned-download")
    @PreAuthorize("hasAnyRole('ADMIN', 'DIRECTOR', 'PROJECT_MANAGER', 'SITE_ENGINEER', 'SITE_SUPERVISOR', 'PROCUREMENT_STORE', 'QUANTITY_COST_COORDINATOR', 'QUALITY_ENGINEER', 'DATA_ANALYST', 'AUDITOR')")
    @Operation(summary = "Generate Presigned Download URL (Epic 8.3)", description = "Generates a time-bounded presigned GET URL for secure document access.", security = @SecurityRequirement(name = "BearerAuth"))
    public ResponseEntity<ApiResponse<PresignedUrlResponse>> generatePresignedDownloadUrl(
            @RequestParam("key") String key,
            @RequestParam(value = "expirationMinutes", defaultValue = "30") int expirationMinutes) {

        PresignedUrlResponse response = storageService.generatePresignedDownloadUrl(key, expirationMinutes);
        return ResponseEntity.ok(ApiResponse.success(response, "Presigned download URL generated successfully"));
    }

    @GetMapping("/download/**")
    @Operation(summary = "Download or Stream File by Key (Epic 8.4)", description = "Streams binary file bytes with verified content-type and inline disposition.")
    public ResponseEntity<byte[]> downloadFile(HttpServletRequest request) {
        String fullPath = request.getRequestURI();
        String fileKey = fullPath.substring(fullPath.indexOf("/download/") + 10);

        byte[] data = storageService.downloadFile(fileKey);
        String contentType = storageService.getContentType(fileKey);

        String fileName = fileKey.contains("/") ? fileKey.substring(fileKey.lastIndexOf('/') + 1) : fileKey;

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.parseMediaType(contentType));
        headers.setContentDisposition(ContentDisposition.inline().filename(fileName).build());
        headers.setContentLength(data.length);

        return new ResponseEntity<>(data, headers, HttpStatus.OK);
    }

    @PostMapping(value = "/issues/{issueId}/photo", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasAnyRole('ADMIN', 'QUALITY_ENGINEER', 'SITE_ENGINEER', 'PROJECT_MANAGER')")
    @Operation(summary = "Attach Defect Proof Photo to Issue/NCR (Epic 8.5)", description = "Stores photo, links to ProjectIssue, and creates a ProjectDocument entry.", security = @SecurityRequirement(name = "BearerAuth"))
    public ResponseEntity<ApiResponse<FileUploadResponse>> uploadIssuePhoto(
            @PathVariable Long issueId,
            @RequestParam("file") MultipartFile file,
            @RequestParam(value = "photoType", defaultValue = "INITIAL") String photoType) {

        ProjectIssue issue = projectIssueRepository.findById(issueId)
                .orElseThrow(() -> new ResourceNotFoundException("Project issue not found with id: " + issueId));

        FileUploadResponse uploadResponse = storageService.uploadFile(file, "DEFECTS", issue.getProjectId());

        if ("RESOLUTION".equalsIgnoreCase(photoType)) {
            issue.setResolutionPhotoUrl(uploadResponse.getFileUrl());
        } else {
            issue.setInitialPhotoUrl(uploadResponse.getFileUrl());
        }
        projectIssueRepository.save(issue);

        // Register in Document Management repository
        ProjectDocument doc = ProjectDocument.builder()
                .projectId(issue.getProjectId())
                .title("Defect Proof: " + issue.getTitle() + " (" + photoType + ")")
                .category("DEFECT_EVIDENCE")
                .objectUrl(uploadResponse.getFileUrl())
                .version("v1.0")
                .uploadedBy(issue.getReportedBy() != null ? issue.getReportedBy() : "QC_Inspector")
                .status("ACTIVE")
                .build();
        projectDocumentRepository.save(doc);

        return new ResponseEntity<>(ApiResponse.created(uploadResponse, "Defect photo attached successfully to issue #" + issueId), HttpStatus.CREATED);
    }

    @PostMapping(value = "/grn/{grnId}/proof", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasAnyRole('ADMIN', 'PROCUREMENT_STORE', 'SITE_SUPERVISOR', 'QUALITY_ENGINEER')")
    @Operation(summary = "Attach Delivery Challan / Gate Proof to GRN (Epic 8.6)", description = "Stores proof, updates Grn.deliveryEvidenceUrl, and registers an INVOICE_EVIDENCE document.", security = @SecurityRequirement(name = "BearerAuth"))
    public ResponseEntity<ApiResponse<FileUploadResponse>> uploadGrnProof(
            @PathVariable Long grnId,
            @RequestParam("file") MultipartFile file) {

        Grn grn = grnRepository.findById(grnId)
                .orElseThrow(() -> new ResourceNotFoundException("GRN not found with id: " + grnId));

        Long projectId = (grn.getProjectId() != null) ? grn.getProjectId() : 1L;
        FileUploadResponse uploadResponse = storageService.uploadFile(file, "GRN_PROOF", projectId);

        grn.setDeliveryEvidenceUrl(uploadResponse.getFileUrl());
        grnRepository.save(grn);

        ProjectDocument doc = ProjectDocument.builder()
                .projectId(projectId)
                .title("Gate Entry & Delivery Challan: " + (grn.getDcNumber() != null ? grn.getDcNumber() : "GRN-" + grn.getId()))
                .category("INVOICE_EVIDENCE")
                .objectUrl(uploadResponse.getFileUrl())
                .version("v1.0")
                .uploadedBy(grn.getReceivedBy() != null ? grn.getReceivedBy() : "Store_Incharge")
                .status("ACTIVE")
                .build();
        projectDocumentRepository.save(doc);

        return new ResponseEntity<>(ApiResponse.created(uploadResponse, "Delivery challan proof attached to GRN #" + grnId), HttpStatus.CREATED);
    }
}

