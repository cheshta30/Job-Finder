package com.jsp.controller;

import com.jsp.entity.*;
import com.jsp.exception.*;
import com.jsp.repository.*;
import com.jsp.service.EmailService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.*;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/saved-jobs")
@RequiredArgsConstructor
public class SavedJobController {

    private final SavedJobRepository savedJobRepository;
    private final JobPostRepository jobPostRepository;
    private final com.jsp.repository.UserRepository userRepository;

    @PostMapping("/{jobId}")
    public ResponseEntity<Map<String, Object>> toggle(
            @PathVariable Long jobId,
            @AuthenticationPrincipal User user) {
        boolean isSaved = savedJobRepository.existsByUserUserIdAndJobJobId(user.getUserId(), jobId);
        if (isSaved) {
            savedJobRepository.deleteByUserIdAndJobId(user.getUserId(), jobId);
            return ResponseEntity.ok(Map.of("saved", false, "message", "Job removed from saved jobs."));
        } else {
            JobPost job = jobPostRepository.findById(jobId)
                    .orElseThrow(() -> new NotFoundException("Job not found."));
            User fullUser = userRepository.findById(user.getUserId()).orElseThrow();
            SavedJob sj = SavedJob.builder().user(fullUser).job(job).build();
            savedJobRepository.save(sj);
            return ResponseEntity.ok(Map.of("saved", true, "message", "Job saved."));
        }
    }

    @GetMapping
    public ResponseEntity<Page<Map<String, Object>>> getSavedJobs(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @AuthenticationPrincipal User user) {
        Pageable pageable = PageRequest.of(page, size, Sort.by("savedAt").descending());
        Page<Map<String, Object>> result = savedJobRepository.findByUserId(user.getUserId(), pageable)
                .map(sj -> {
                    JobPost j = sj.getJob();
                    Map<String, Object> m = new java.util.LinkedHashMap<>();
                    m.put("jobId", j.getJobId());
                    m.put("title", j.getTitle());
                    m.put("companyName", j.getEmployer().getCompanyName());
                    m.put("location", j.getLocation() != null ? j.getLocation() : "");
                    m.put("jobType", j.getJobType() != null ? j.getJobType().name() : "");
                    m.put("savedAt", sj.getSavedAt());
                    m.put("status", j.getStatus().name());
                    return m;
                });
        return ResponseEntity.ok(result);
    }
}
