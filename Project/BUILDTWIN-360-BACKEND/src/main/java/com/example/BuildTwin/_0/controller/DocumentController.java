package com.example.BuildTwin._0.controller;

import com.example.BuildTwin._0.domain.documents.model.ProjectDocument;
import com.example.BuildTwin._0.domain.documents.service.DocumentService;
import com.example.BuildTwin._0.dto.ApiResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import com.example.BuildTwin._0.domain.projects.model.Project;

@RestController
@RequestMapping("/api/v1/documents")
@RequiredArgsConstructor
@Tag(name = "15. Document & Photo Repository", description = "Centralized project document management, version control & photo metadata (FR-110 - FR-114)")
public class DocumentController {

    private final DocumentService documentService;
    private final com.example.BuildTwin._0.domain.storage.service.StorageService storageService;

    @PostMapping(value = "/upload-file", consumes = org.springframework.http.MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasAnyRole('ADMIN', 'DIRECTOR', 'PROJECT_MANAGER', 'SITE_ENGINEER', 'SITE_SUPERVISOR', 'PROCUREMENT_STORE', 'QUANTITY_COST_COORDINATOR', 'QUALITY_ENGINEER', 'DATA_ANALYST', 'AUDITOR')")
    @Operation(summary = "Direct Binary File Upload (FR-110)", description = "Saves binary document to storage and registers document metadata record with version tracking.", security = @SecurityRequirement(name = "BearerAuth"))
    public ResponseEntity<ApiResponse<ProjectDocument>> uploadFile(
            @RequestParam("file") org.springframework.web.multipart.MultipartFile file,
            @RequestParam(value = "projectId", defaultValue = "1") Long projectId,
            @RequestParam(value = "category", defaultValue = "DRAWING") String category,
            @RequestParam(value = "title", required = false) String title) {

        com.example.BuildTwin._0.domain.storage.dto.FileUploadResponse upload = storageService.uploadFile(file,
                category, projectId);

        String docTitle = (title != null && !title.isBlank()) ? title : file.getOriginalFilename();
        ProjectDocument doc = ProjectDocument.builder()
                .projectId(projectId)
                .title(docTitle)
                .category(category)
                .objectUrl(upload.getFileUrl())
                .version("v1.0")
                .uploadedBy("Current_User")
                .status("ACTIVE")
                .build();
        ProjectDocument saved = documentService.uploadDocument(doc);
        return new ResponseEntity<>(
                ApiResponse.created(saved, "Binary file uploaded and document registered successfully"),
                HttpStatus.CREATED);
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'DIRECTOR', 'PROJECT_MANAGER', 'SITE_ENGINEER', 'SITE_SUPERVISOR', 'PROCUREMENT_STORE', 'QUANTITY_COST_COORDINATOR', 'QUALITY_ENGINEER', 'DATA_ANALYST', 'AUDITOR')")
    @Operation(summary = "Upload Document Metadata (FR-110, FR-111)", description = "Stores metadata for drawings, approvals, BOQs, quotations, reports, and invoice evidence.", security = @SecurityRequirement(name = "BearerAuth"))
    public ResponseEntity<ApiResponse<ProjectDocument>> uploadDocument(@Valid @RequestBody ProjectDocument document) {
        ProjectDocument uploaded = documentService.uploadDocument(document);
        return new ResponseEntity<>(ApiResponse.created(uploaded, "Document uploaded successfully"),
                HttpStatus.CREATED);
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'DIRECTOR', 'PROJECT_MANAGER', 'SITE_ENGINEER', 'SITE_SUPERVISOR', 'PROCUREMENT_STORE', 'QUANTITY_COST_COORDINATOR', 'QUALITY_ENGINEER', 'DATA_ANALYST', 'AUDITOR')")
    @Operation(summary = "Get Document By ID", description = "Retrieves document metadata by ID.", security = @SecurityRequirement(name = "BearerAuth"))
    public ResponseEntity<ApiResponse<ProjectDocument>> getDocumentById(@PathVariable Long id) {
        ProjectDocument document = documentService.getDocumentById(id);
        return ResponseEntity.ok(ApiResponse.success(document, "Document fetched successfully"));
    }

    @GetMapping("/project/{projectId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'DIRECTOR', 'PROJECT_MANAGER', 'SITE_ENGINEER', 'SITE_SUPERVISOR', 'PROCUREMENT_STORE', 'QUANTITY_COST_COORDINATOR', 'QUALITY_ENGINEER', 'DATA_ANALYST', 'AUDITOR')")
    @Operation(summary = "Get Documents By Project (FR-113)", description = "Retrieves all project documents and versions.", security = @SecurityRequirement(name = "BearerAuth"))
    public ResponseEntity<ApiResponse<List<ProjectDocument>>> getDocumentsByProject(@PathVariable Long projectId) {
        List<ProjectDocument> documents = documentService.getDocumentsByProject(projectId);
        return ResponseEntity.ok(ApiResponse.success(documents, "Project documents fetched successfully"));
    }

    @GetMapping("/project/{projectId}/category/{category}")
    @PreAuthorize("hasAnyRole('ADMIN', 'DIRECTOR', 'PROJECT_MANAGER', 'SITE_ENGINEER', 'SITE_SUPERVISOR', 'PROCUREMENT_STORE', 'QUANTITY_COST_COORDINATOR', 'QUALITY_ENGINEER', 'DATA_ANALYST', 'AUDITOR')")
    @Operation(summary = "Filter Documents By Category (FR-113)", description = "Filters project documents by category (DRAWING, APPROVAL, BOQ, etc.).", security = @SecurityRequirement(name = "BearerAuth"))
    public ResponseEntity<ApiResponse<List<ProjectDocument>>> getDocumentsByCategory(@PathVariable Long projectId,
            @PathVariable String category) {
        List<ProjectDocument> documents = documentService.getDocumentsByProjectAndCategory(projectId, category);
        return ResponseEntity.ok(ApiResponse.success(documents, "Category documents fetched successfully"));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'PROJECT_MANAGER', 'SITE_ENGINEER')")
    @Operation(summary = "Delete Project Document", description = "Deletes a project document metadata record by ID.", security = @SecurityRequirement(name = "BearerAuth"))
    public ResponseEntity<ApiResponse<Void>> deleteDocument(@PathVariable Long id) {
        documentService.deleteDocument(id);
        return ResponseEntity.ok(ApiResponse.success(null, "Document deleted successfully"));
    }
}
