package com.jsp.util;

import com.jsp.exception.BadRequestException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.*;
import java.time.Instant;

@Service
public class FileStorageService {

    @Value("${app.upload.base-dir}")
    private String baseDir;

    private static final long MAX_CV_SIZE = 5 * 1024 * 1024L;
    private static final long MAX_LOGO_SIZE = 2 * 1024 * 1024L;

    public String storeCv(MultipartFile file, Long userId) {
        validateCv(file);
        String filename = Instant.now().toEpochMilli() + "_" + sanitize(file.getOriginalFilename());
        Path dir = Paths.get(baseDir, "cvs", String.valueOf(userId));
        return storeFile(file, dir, filename);
    }

    public String storeLogo(MultipartFile file, Long employerId) {
        validateLogo(file);
        String filename = "logo" + getExtension(file.getOriginalFilename());
        Path dir = Paths.get(baseDir, "logos", String.valueOf(employerId));
        return storeFile(file, dir, filename);
    }

    public Path resolveCv(Long userId, String filename) {
        return Paths.get(baseDir, "cvs", String.valueOf(userId), filename);
    }

    public Path resolveLogo(Long employerId, String filename) {
        return Paths.get(baseDir, "logos", String.valueOf(employerId), filename);
    }

    private String storeFile(MultipartFile file, Path dir, String filename) {
        try {
            Files.createDirectories(dir);
            Path dest = dir.resolve(filename);
            Files.copy(file.getInputStream(), dest, StandardCopyOption.REPLACE_EXISTING);
            return dest.toString();
        } catch (IOException e) {
            throw new RuntimeException("Failed to store file: " + e.getMessage(), e);
        }
    }

    private void validateCv(MultipartFile file) {
        if (file == null || file.isEmpty()) throw new BadRequestException("A CV file is required.");
        if (!"application/pdf".equals(file.getContentType())) throw new BadRequestException("CV must be a PDF file.");
        if (file.getSize() > MAX_CV_SIZE) throw new BadRequestException("CV file must not exceed 5 MB.");
    }

    private void validateLogo(MultipartFile file) {
        if (file == null || file.isEmpty()) throw new BadRequestException("A logo file is required.");
        String ct = file.getContentType();
        if (ct == null || (!ct.startsWith("image/")))
            throw new BadRequestException("Logo must be an image file (jpg, png, gif) under 2 MB.");
        if (file.getSize() > MAX_LOGO_SIZE) throw new BadRequestException("Logo must be under 2 MB.");
    }

    private String sanitize(String name) {
        if (name == null) return "file";
        return name.replaceAll("[^a-zA-Z0-9._-]", "_");
    }

    private String getExtension(String name) {
        if (name == null) return "";
        int i = name.lastIndexOf('.');
        return i >= 0 ? name.substring(i) : "";
    }
}
