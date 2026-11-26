package com.jsp.controller;

import com.jsp.dto.request.JobRequest;
import com.jsp.dto.response.*;
import com.jsp.entity.User;
import com.jsp.service.AiEvaluationService;
import com.jsp.service.AiSearchService;
import com.jsp.service.JobService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.http.*;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/jobs")
@RequiredArgsConstructor
public class JobController {

    private final JobService jobService;
    private final AiSearchService aiSearchService;
    private final AiEvaluationService aiEvaluationService;

    @GetMapping
    public ResponseEntity<Page<JobSummaryDto>> search(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String location,
            @RequestParam(required = false) String jobType,
            @RequestParam(required = false) Integer salaryMin,
            @RequestParam(required = false) Integer salaryMax,
            @RequestParam(required = false) String experienceLevel,
            @RequestParam(required = false) Boolean isRemote,
            @RequestParam(required = false) Integer daysPosted,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @AuthenticationPrincipal(errorOnInvalidType = false) User currentUser) {
        return ResponseEntity.ok(jobService.searchJobs(keyword, category, location, jobType,
                salaryMin, salaryMax, experienceLevel, isRemote, daysPosted, page, size, currentUser));
    }

    @GetMapping("/search/ai")
    public ResponseEntity<Page<JobSummaryDto>> aiSearch(
            @RequestParam String query,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @AuthenticationPrincipal(errorOnInvalidType = false) User currentUser) {
        JobSearchParams params = aiSearchService.parseQuery(query);
        return ResponseEntity.ok(jobService.searchJobs(
                params.keyword(), params.category(), params.location(), params.jobType(),
                params.salaryMin(), params.salaryMax(), params.experienceLevel(),
                params.isRemote(), null, page, size, currentUser));
    }

    @GetMapping("/{id}")
    public ResponseEntity<JobDetailDto> getJob(@PathVariable Long id) {
        return ResponseEntity.ok(jobService.getJob(id));
    }

    @PostMapping
    public ResponseEntity<Map<String, Object>> createJob(
            @Valid @RequestBody JobRequest req,
            @AuthenticationPrincipal User employer) {
        return ResponseEntity.status(HttpStatus.CREATED).body(jobService.createJob(req, employer));
    }

    @PutMapping("/{id}")
    public ResponseEntity<Map<String, String>> updateJob(
            @PathVariable Long id,
            @Valid @RequestBody JobRequest req,
            @AuthenticationPrincipal User employer) {
        jobService.updateJob(id, req, employer);
        return ResponseEntity.ok(Map.of("message", "Job updated successfully."));
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<Map<String, Object>> updateStatus(
            @PathVariable Long id,
            @RequestBody Map<String, String> body,
            @AuthenticationPrincipal User employer) {
        return ResponseEntity.ok(jobService.updateJobStatus(id, body.get("status"), employer));
    }

    @GetMapping("/employer/mine")
    public ResponseEntity<Page<JobSummaryDto>> myJobs(
            @RequestParam(required = false) String status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @AuthenticationPrincipal User employer) {
        return ResponseEntity.ok(jobService.getEmployerJobs(employer, status, page, size));
    }

    @GetMapping("/{id}/applicants")
    public ResponseEntity<Page<ApplicationDto>> getApplicants(
            @PathVariable Long id,
            @RequestParam(required = false) String name,
            @RequestParam(required = false) String status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @AuthenticationPrincipal User employer) {
        return ResponseEntity.ok(jobService.getJobApplicants(id, employer, name, status, page, size));
    }

    @PostMapping("/{jobId}/applicants/{applicationId}/evaluate")
    public ResponseEntity<AiEvaluationDto> evaluateCandidate(
            @PathVariable Long jobId,
            @PathVariable Long applicationId,
            @RequestParam(defaultValue = "false") boolean force,
            @AuthenticationPrincipal User employer) {
        return ResponseEntity.ok(aiEvaluationService.evaluate(applicationId, employer, force));
    }
}
