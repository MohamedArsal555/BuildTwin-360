package com.example.BuildTwin._0.domain.storage.util;

import com.example.BuildTwin._0.exception.BadRequestException;
import org.springframework.web.multipart.MultipartFile;

import java.util.Arrays;
import java.util.HashSet;
import java.util.Locale;
import java.util.Set;

public final class FileValidationUtil {

    private static final Set<String> ALLOWED_EXTENSIONS = new HashSet<>(Arrays.asList(
            "jpg", "jpeg", "png", "webp", "gif", "svg",
            "pdf", "doc", "docx", "xls", "xlsx", "csv", "dwg", "dxf"
    ));

    private static final Set<String> BLOCKED_EXTENSIONS = new HashSet<>(Arrays.asList(
            "exe", "sh", "bat", "cmd", "jar", "php", "jsp", "asp", "aspx", "py", "js", "vbs", "msi", "dll", "com", "bin"
    ));

    private static final Set<String> ALLOWED_MIME_PREFIXES = new HashSet<>(Arrays.asList(
            "image/jpeg", "image/png", "image/webp", "image/gif", "image/svg+xml",
            "application/pdf", "application/msword",
            "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            "application/vnd.ms-excel",
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            "text/csv", "application/acad", "image/vnd.dwg", "application/octet-stream"
    ));

    private FileValidationUtil() {
    }

    public static void validateFile(MultipartFile file, long maxFileSizeMb) {
        if (file == null || file.isEmpty()) {
            throw new BadRequestException("Uploaded file cannot be empty");
        }

        String originalFilename = file.getOriginalFilename();
        if (originalFilename == null || originalFilename.trim().isEmpty()) {
            throw new BadRequestException("File name cannot be empty");
        }

        // 1. Path traversal check
        validateFileNameSecurity(originalFilename);

        // 2. File size check
        long maxSizeBytes = maxFileSizeMb * 1024L * 1024L;
        if (file.getSize() > maxSizeBytes) {
            throw new BadRequestException("File size exceeds maximum allowed limit of " + maxFileSizeMb + " MB");
        }

        // 3. Extension check
        String ext = getFileExtension(originalFilename);
        if (BLOCKED_EXTENSIONS.contains(ext)) {
            throw new BadRequestException("Dangerous executable file type is blocked: ." + ext);
        }
        if (!ALLOWED_EXTENSIONS.contains(ext)) {
            throw new BadRequestException("Unsupported file extension: ." + ext + ". Allowed: " + ALLOWED_EXTENSIONS);
        }

        // 4. Content Type check
        String contentType = file.getContentType();
        if (contentType != null && !contentType.isBlank()) {
            String lowerType = contentType.toLowerCase(Locale.ROOT).trim();
            boolean mimeAllowed = ALLOWED_MIME_PREFIXES.stream().anyMatch(lowerType::startsWith);
            if (!mimeAllowed) {
                throw new BadRequestException("Invalid or unsupported file MIME type: " + contentType);
            }
        }
    }

    public static void validateFileNameSecurity(String fileName) {
        if (fileName == null || fileName.isBlank()) {
            throw new BadRequestException("File name cannot be empty");
        }
        if (fileName.contains("..") || fileName.contains("/") || fileName.contains("\\") || fileName.contains("\0")) {
            throw new BadRequestException("Path traversal or illegal characters detected in file name");
        }
        String ext = getFileExtension(fileName);
        if (BLOCKED_EXTENSIONS.contains(ext)) {
            throw new BadRequestException("Dangerous executable file type is blocked: ." + ext);
        }
    }

    public static String sanitizeFileName(String fileName) {
        if (fileName == null) return "file";
        String clean = fileName.trim().replaceAll("[^a-zA-Z0-9._-]", "_");
        if (clean.isEmpty()) return "file";
        return clean;
    }

    public static String getFileExtension(String fileName) {
        if (fileName == null || !fileName.contains(".")) {
            return "";
        }
        int lastDot = fileName.lastIndexOf('.');
        return fileName.substring(lastDot + 1).toLowerCase(Locale.ROOT).trim();
    }
}

