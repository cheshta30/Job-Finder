package com.jsp.service;

import com.jsp.entity.*;
import com.jsp.exception.*;
import com.jsp.repository.*;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class AdminService {

    private final UserRepository userRepository;
    private final EmployerProfileRepository employerProfileRepository;
    private final JobPostRepository jobPostRepository;
    private final ApplicationRepository applicationRepository;
    private final AuditLogRepository auditLogRepository;
    private final EmailService emailService;
    private final RefreshTokenRepository refreshTokenRepository;
    private final GeminiService geminiService;

    private final ObjectMapper objectMapper = new ObjectMapper();
    private volatile Map<String, Object> aiInsightsCache = null;
    private volatile long aiInsightsCachedAt = 0;

    public Map<String, Object> getStats() {
        long totalUsers = userRepository.count();
        long applicants = userRepository.search(null, User.Role.APPLICANT, null, Pageable.unpaged()).getTotalElements();
        long employers = userRepository.search(null, User.Role.EMPLOYER, null, Pageable.unpaged()).getTotalElements();
        long admins = userRepository.search(null, User.Role.ADMIN, null, Pageable.unpaged()).getTotalElements();
        long activeJobs = jobPostRepository.countActiveJobs();
        long appsThisMonth = applicationRepository.countThisMonth(LocalDateTime.now().withDayOfMonth(1).withHour(0));
        long pending = employerProfileRepository.findPendingEmployers(Pageable.unpaged()).getTotalElements();

        return Map.of(
                "totalUsers", totalUsers,
                "usersByRole", Map.of("APPLICANT", applicants, "EMPLOYER", employers, "ADMIN", admins),
                "activeJobs", activeJobs,
                "applicationsThisMonth", appsThisMonth,
                "pendingEmployerApprovals", pending
        );
    }

    public Page<Map<String, Object>> getPendingEmployers(int page, int size) {
        Pageable pageable = PageRequest.of(page, size, Sort.by("employerId").descending());
        return employerProfileRepository.findPendingEmployers(pageable).map(ep -> Map.of(
                "userId", ep.getUser().getUserId(),
                "employerId", ep.getEmployerId(),
                "companyName", ep.getCompanyName(),
                "registrationNumber", ep.getRegistrationNumber() != null ? ep.getRegistrationNumber() : "",
                "email", ep.getUser().getEmail(),
                "registeredAt", ep.getUser().getCreatedAt()
        ));
    }

    @Transactional
    public void approveEmployer(Long userId, String adminEmail) {
        User user = userRepository.findById(userId).orElseThrow(() -> new NotFoundException("User not found."));
        EmployerProfile ep = employerProfileRepository.findByUser(user)
                .orElseThrow(() -> new NotFoundException("Employer profile not found."));
        user.setStatus(User.UserStatus.ACTIVE);
        ep.setApprovedAt(LocalDateTime.now());
        userRepository.save(user);
        employerProfileRepository.save(ep);
        emailService.sendEmployerApproved(user.getEmail(), ep.getCompanyName());
        auditLog(adminEmail, "EMPLOYER_APPROVED", "EMPLOYER", ep.getEmployerId(), "Approved " + ep.getCompanyName());
    }

    @Transactional
    public void rejectEmployer(Long userId, String reason, String adminEmail) {
        if (reason == null || reason.isBlank()) throw new BadRequestException("Rejection reason is required.");
        User user = userRepository.findById(userId).orElseThrow(() -> new NotFoundException("User not found."));
        EmployerProfile ep = employerProfileRepository.findByUser(user)
                .orElseThrow(() -> new NotFoundException("Employer profile not found."));
        user.setStatus(User.UserStatus.REJECTED);
        userRepository.save(user);
        emailService.sendEmployerRejected(user.getEmail(), ep.getCompanyName(), reason);
        auditLog(adminEmail, "EMPLOYER_REJECTED", "EMPLOYER", ep.getEmployerId(), "Rejected " + ep.getCompanyName() + ": " + reason);
    }

    public Page<Map<String, Object>> getUsers(String search, String role, String status, int page, int size) {
        User.Role roleEnum = null;
        User.UserStatus statusEnum = null;
        if (role != null && !role.isBlank()) {
            try { roleEnum = User.Role.valueOf(role); } catch (IllegalArgumentException ignored) {}
        }
        if (status != null && !status.isBlank()) {
            try { statusEnum = User.UserStatus.valueOf(status); } catch (IllegalArgumentException ignored) {}
        }
        Pageable pageable = PageRequest.of(page, size, Sort.by("createdAt").descending());
        return userRepository.search(search, roleEnum, statusEnum, pageable).map(u -> Map.of(
                "userId", u.getUserId(),
                "firstName", getName(u, true),
                "lastName", getName(u, false),
                "email", u.getEmail(),
                "role", u.getRole().name(),
                "status", u.getStatus().name(),
                "createdAt", u.getCreatedAt()
        ));
    }

    @Transactional
    public void suspendUser(Long userId, String adminEmail) {
        User user = userRepository.findById(userId).orElseThrow(() -> new NotFoundException("User not found."));
        user.setStatus(User.UserStatus.SUSPENDED);
        userRepository.save(user);
        refreshTokenRepository.revokeAllByUserId(userId);
        auditLog(adminEmail, "USER_SUSPENDED", "USER", userId, "Suspended " + user.getEmail());
    }

    @Transactional
    public void unsuspendUser(Long userId, String adminEmail) {
        User user = userRepository.findById(userId).orElseThrow(() -> new NotFoundException("User not found."));
        user.setStatus(User.UserStatus.ACTIVE);
        userRepository.save(user);
        auditLog(adminEmail, "USER_UNSUSPENDED", "USER", userId, "Unsuspended " + user.getEmail());
    }

    public Page<Map<String, Object>> getJobs(String search, String status, int page, int size) {
        Pageable pageable = PageRequest.of(page, size, Sort.by("createdAt").descending());
        var spec = buildJobSpec(search, status);
        return jobPostRepository.findAll(spec, pageable).map(j -> Map.of(
                "jobId", j.getJobId(),
                "title", j.getTitle(),
                "companyName", j.getEmployer().getCompanyName(),
                "category", j.getCategory() != null ? j.getCategory() : "",
                "status", j.getStatus().name(),
                "postedAt", j.getCreatedAt()
        ));
    }

    @Transactional
    public void deleteJob(Long jobId, String adminEmail) {
        JobPost job = jobPostRepository.findById(jobId).orElseThrow(() -> new NotFoundException("Job not found."));
        job.setStatus(JobPost.JobStatus.DELETED);
        jobPostRepository.save(job);
        int cancelled = jobPostRepository.cancelApplicationsForJob(jobId);
        auditLog(adminEmail, "JOB_DELETED", "JOB", jobId, "Deleted '" + job.getTitle() + "', cancelled " + cancelled + " applications");
    }

    public Page<Map<String, Object>> getAuditLog(String search, int page, int size) {
        Pageable pageable = PageRequest.of(page, size, Sort.by("createdAt").descending());
        return auditLogRepository.search(search, pageable).map(a -> Map.of(
                "logId", a.getLogId(),
                "actorEmail", a.getActorEmail(),
                "action", a.getAction(),
                "targetType", a.getTargetType() != null ? a.getTargetType() : "",
                "targetId", a.getTargetId() != null ? a.getTargetId() : "",
                "details", a.getDetails() != null ? a.getDetails() : "",
                "createdAt", a.getCreatedAt()
        ));
    }

    public String exportUsersCsv() {
        StringBuilder sb = new StringBuilder("ID,First Name,Last Name,Email,Role,Status,Registered\n");
        userRepository.findAll().forEach(u -> {
            sb.append(u.getUserId()).append(',')
              .append(getName(u, true)).append(',')
              .append(getName(u, false)).append(',')
              .append(u.getEmail()).append(',')
              .append(u.getRole().name()).append(',')
              .append(u.getStatus().name()).append(',')
              .append(u.getCreatedAt().toLocalDate()).append('\n');
        });
        return sb.toString();
    }

    public Map<String, Object> getAiInsights(boolean force) {
        if (!force && aiInsightsCachedAt != 0
                && (System.currentTimeMillis() - aiInsightsCachedAt) < 300_000L
                && aiInsightsCache != null) {
            Map<String, Object> cached = new HashMap<>(aiInsightsCache);
            cached.put("cached", true);
            return cached;
        }

        LocalDateTime since = LocalDateTime.now().minusDays(30);
        List<AuditLog> logs = auditLogRepository.findAll().stream()
                .filter(l -> l.getCreatedAt() != null && l.getCreatedAt().isAfter(since))
                .collect(Collectors.toList());

        StringBuilder obs = new StringBuilder();

        // Brute force detection
        logs.stream()
                .filter(l -> "LOGIN_FAILED".equals(l.getAction()))
                .collect(Collectors.groupingBy(AuditLog::getActorEmail, Collectors.counting()))
                .entrySet().stream().filter(e -> e.getValue() >= 3)
                .forEach(e -> obs.append("BRUTE_FORCE: ").append(e.getKey())
                        .append(" had ").append(e.getValue()).append(" failed logins.\n"));

        // Spam job posts
        LocalDateTime yesterday = LocalDateTime.now().minusDays(1);
        logs.stream()
                .filter(l -> "JOB_CREATED".equals(l.getAction()) && l.getCreatedAt().isAfter(yesterday))
                .collect(Collectors.groupingBy(AuditLog::getActorEmail, Collectors.counting()))
                .entrySet().stream().filter(e -> e.getValue() >= 3)
                .forEach(e -> obs.append("SPAM_POSTS: ").append(e.getKey())
                        .append(" created ").append(e.getValue()).append(" jobs in 24h.\n"));

        // Password reset abuse
        logs.stream()
                .filter(l -> "PASSWORD_RESET_REQUESTED".equals(l.getAction()))
                .collect(Collectors.groupingBy(AuditLog::getActorEmail, Collectors.counting()))
                .entrySet().stream().filter(e -> e.getValue() >= 3)
                .forEach(e -> obs.append("RESET_ABUSE: ").append(e.getKey())
                        .append(" requested ").append(e.getValue()).append(" password resets.\n"));

        obs.append("Total audit events in last 30 days: ").append(logs.size()).append("\n");
        obs.append("Total users: ").append(userRepository.count()).append("\n");
        obs.append("Active jobs: ").append(jobPostRepository.countActiveJobs()).append("\n");

        if (obs.length() == 0) obs.append("No anomalies detected in the last 30 days.\n");

        String prompt = """
                You are a security analyst for a job portal. Analyze these system observations and return a JSON health report.
                Return ONLY valid JSON with no markdown:
                {
                  "healthScore": <0-100, higher is healthier>,
                  "summary": "<2-3 sentence overview of system health>",
                  "issues": [
                    {
                      "severity": "<HIGH|MEDIUM|LOW>",
                      "type": "<BRUTE_FORCE|SUSPICIOUS_ACTIVITY|DATA_QUALITY|ANOMALY>",
                      "description": "<specific finding>",
                      "affectedEntity": "<email or system>",
                      "suggestedAction": "<what admin should do>"
                    }
                  ]
                }

                OBSERVATIONS:
                %s
                """.formatted(obs.toString());

        try {
            String raw = geminiService.call(prompt);
            String cleaned = raw.trim();
            if (cleaned.startsWith("```")) {
                cleaned = cleaned.replaceAll("(?s)^```[a-z]*\\n?", "").replaceAll("\\n?```$", "").trim();
            }
            Map<String, Object> result = new HashMap<>(objectMapper.readValue(cleaned, new TypeReference<Map<String, Object>>() {}));
            result.put("generatedAt", LocalDateTime.now().toString());
            result.put("cached", false);

            aiInsightsCache = result;
            aiInsightsCachedAt = System.currentTimeMillis();
            return result;
        } catch (Exception e) {
            if (aiInsightsCache != null) {
                Map<String, Object> fallback = new HashMap<>(aiInsightsCache);
                fallback.put("cached", true);
                fallback.put("error", "AI service unavailable, showing cached data.");
                return fallback;
            }
            Map<String, Object> err = new HashMap<>();
            err.put("error", "AI insights unavailable.");
            err.put("healthScore", null);
            err.put("issues", List.of());
            err.put("cached", false);
            return err;
        }
    }

    private void auditLog(String actor, String action, String targetType, Long targetId, String details) {
        auditLogRepository.save(AuditLog.builder()
                .actorEmail(actor)
                .action(action)
                .targetType(targetType)
                .targetId(targetId)
                .details(details)
                .build());
    }

    private String getName(User u, boolean first) {
        if (u.getApplicantProfile() != null) {
            return first ? u.getApplicantProfile().getFirstName() : u.getApplicantProfile().getLastName();
        }
        if (u.getEmployerProfile() != null) {
            return first ? u.getEmployerProfile().getCompanyName() : "";
        }
        return first ? u.getEmail() : "";
    }

    @SuppressWarnings("unchecked")
    private org.springframework.data.jpa.domain.Specification<JobPost> buildJobSpec(String search, String status) {
        return (root, query, cb) -> {
            var predicates = new java.util.ArrayList<jakarta.persistence.criteria.Predicate>();
            predicates.add(cb.notEqual(root.get("status"), JobPost.JobStatus.DELETED));
            if (search != null && !search.isBlank()) {
                predicates.add(cb.like(cb.lower(root.get("title")), "%" + search.toLowerCase() + "%"));
            }
            if (status != null && !status.isBlank()) {
                try { predicates.add(cb.equal(root.get("status"), JobPost.JobStatus.valueOf(status))); }
                catch (IllegalArgumentException ignored) {}
            }
            return cb.and(predicates.toArray(new jakarta.persistence.criteria.Predicate[0]));
        };
    }
}
