package com.jsp.controller;

import com.jsp.entity.User;
import com.jsp.service.AdminService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.http.*;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/admin")
@RequiredArgsConstructor
public class AdminController {

    private final AdminService adminService;

    @GetMapping("/stats")
    public ResponseEntity<Map<String, Object>> stats() {
        return ResponseEntity.ok(adminService.getStats());
    }

    @GetMapping("/employers/pending")
    public ResponseEntity<Page<Map<String, Object>>> pendingEmployers(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        return ResponseEntity.ok(adminService.getPendingEmployers(page, size));
    }

    @PatchMapping("/employers/{userId}/approve")
    public ResponseEntity<Map<String, String>> approveEmployer(
            @PathVariable Long userId,
            @AuthenticationPrincipal User admin) {
        adminService.approveEmployer(userId, admin.getEmail());
        return ResponseEntity.ok(Map.of("message", "Employer approved. Notification email sent."));
    }

    @PatchMapping("/employers/{userId}/reject")
    public ResponseEntity<Map<String, String>> rejectEmployer(
            @PathVariable Long userId,
            @RequestBody Map<String, String> body,
            @AuthenticationPrincipal User admin) {
        adminService.rejectEmployer(userId, body.get("reason"), admin.getEmail());
        return ResponseEntity.ok(Map.of("message", "Employer rejected. Rejection email sent with reason."));
    }

    @GetMapping("/users")
    public ResponseEntity<Page<Map<String, Object>>> users(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String role,
            @RequestParam(required = false) String status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        return ResponseEntity.ok(adminService.getUsers(search, role, status, page, size));
    }

    @PatchMapping("/users/{userId}/suspend")
    public ResponseEntity<Map<String, String>> suspend(
            @PathVariable Long userId,
            @AuthenticationPrincipal User admin) {
        adminService.suspendUser(userId, admin.getEmail());
        return ResponseEntity.ok(Map.of("message", "User account suspended."));
    }

    @PatchMapping("/users/{userId}/unsuspend")
    public ResponseEntity<Map<String, String>> unsuspend(
            @PathVariable Long userId,
            @AuthenticationPrincipal User admin) {
        adminService.unsuspendUser(userId, admin.getEmail());
        return ResponseEntity.ok(Map.of("message", "User account unsuspended."));
    }

    @GetMapping("/users/export/csv")
    public ResponseEntity<String> exportCsv() {
        String csv = adminService.exportUsersCsv();
        return ResponseEntity.ok()
                .contentType(MediaType.TEXT_PLAIN)
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"users.csv\"")
                .body(csv);
    }

    @GetMapping("/jobs")
    public ResponseEntity<Page<Map<String, Object>>> jobs(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        return ResponseEntity.ok(adminService.getJobs(search, status, page, size));
    }

    @DeleteMapping("/jobs/{jobId}")
    public ResponseEntity<Map<String, String>> deleteJob(
            @PathVariable Long jobId,
            @AuthenticationPrincipal User admin) {
        adminService.deleteJob(jobId, admin.getEmail());
        return ResponseEntity.ok(Map.of("message", "Job deleted. Associated applications have been archived."));
    }

    @GetMapping("/audit")
    public ResponseEntity<Page<Map<String, Object>>> audit(
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        return ResponseEntity.ok(adminService.getAuditLog(search, page, size));
    }

    @GetMapping("/ai-insights")
    public ResponseEntity<Map<String, Object>> getAiInsights(
            @RequestParam(defaultValue = "false") boolean force) {
        return ResponseEntity.ok(adminService.getAiInsights(force));
    }
}
