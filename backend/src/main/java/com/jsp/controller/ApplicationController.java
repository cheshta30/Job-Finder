package com.jsp.controller;

import com.jsp.dto.response.ApplicationDto;
import com.jsp.entity.User;
import com.jsp.service.ApplicationService;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.PathResource;
import org.springframework.core.io.Resource;
import org.springframework.data.domain.Page;
import org.springframework.http.*;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.nio.file.Path;
import java.util.Map;

@RestController
@RequestMapping("/applications")
@RequiredArgsConstructor
public class ApplicationController {

    private final ApplicationService applicationService;

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<Map<String, Object>> submit(
            @RequestParam Long jobId,
            @RequestParam(required = false) String coverLetter,
            @RequestPart("cvFile") MultipartFile cvFile,
            @AuthenticationPrincipal User applicant) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(applicationService.submitApplication(jobId, coverLetter, cvFile, applicant));
    }

    @GetMapping("/mine")
    public ResponseEntity<Page<ApplicationDto>> myApplications(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @AuthenticationPrincipal User applicant) {
        return ResponseEntity.ok(applicationService.getMyApplications(applicant, page, size));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Map<String, String>> withdraw(
            @PathVariable Long id,
            @AuthenticationPrincipal User applicant) {
        applicationService.withdrawApplication(id, applicant);
        return ResponseEntity.ok(Map.of("message", "Application withdrawn successfully."));
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<ApplicationDto> updateStatus(
            @PathVariable Long id,
            @RequestBody Map<String, String> body,
            @AuthenticationPrincipal User employer) {
        return ResponseEntity.ok(applicationService.updateApplicationStatus(id, body.get("status"), employer));
    }

    @GetMapping("/{id}/cv")
    public ResponseEntity<Resource> downloadCv(
            @PathVariable Long id,
            @AuthenticationPrincipal User employer) {
        Path path = applicationService.getCvPath(id, employer);
        Resource resource = new PathResource(path);
        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_PDF)
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + path.getFileName() + "\"")
                .body(resource);
    }
}
