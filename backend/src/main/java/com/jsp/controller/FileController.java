package com.jsp.controller;

import com.jsp.exception.NotFoundException;
import com.jsp.util.FileStorageService;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.PathResource;
import org.springframework.core.io.Resource;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;

import java.nio.file.Files;
import java.nio.file.Path;

@RestController
@RequestMapping("/files")
@RequiredArgsConstructor
public class FileController {

    private final FileStorageService fileStorageService;

    @GetMapping("/logos/{employerId}/{filename}")
    public ResponseEntity<Resource> getLogo(
            @PathVariable Long employerId,
            @PathVariable String filename) {
        Path path = fileStorageService.resolveLogo(employerId, filename);
        if (!Files.exists(path)) throw new NotFoundException("File not found.");
        MediaType mediaType = detectMediaType(filename);
        return ResponseEntity.ok().contentType(mediaType).body(new PathResource(path));
    }

    @GetMapping("/cvs/{userId}/{filename}")
    public ResponseEntity<Resource> getCv(
            @PathVariable Long userId,
            @PathVariable String filename) {
        Path path = fileStorageService.resolveCv(userId, filename);
        if (!Files.exists(path)) throw new NotFoundException("File not found.");
        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_PDF)
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + filename + "\"")
                .body(new PathResource(path));
    }

    private MediaType detectMediaType(String filename) {
        if (filename.endsWith(".png")) return MediaType.IMAGE_PNG;
        if (filename.endsWith(".gif")) return MediaType.IMAGE_GIF;
        return MediaType.IMAGE_JPEG;
    }
}
