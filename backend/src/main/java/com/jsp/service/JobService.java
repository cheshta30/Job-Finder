package com.jsp.service;

import com.jsp.dto.request.JobRequest;
import com.jsp.dto.response.ApplicationDto;
import com.jsp.dto.response.JobDetailDto;
import com.jsp.dto.response.JobSummaryDto;
import com.jsp.entity.*;
import com.jsp.entity.JobPost.JobStatus;
import com.jsp.entity.JobPost.JobType;
import com.jsp.entity.JobPost.ExperienceLevel;
import com.jsp.exception.*;
import com.jsp.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.*;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import jakarta.persistence.criteria.Predicate;
import java.time.LocalDateTime;
import java.util.*;

@Service
@RequiredArgsConstructor
public class JobService {

    private final JobPostRepository jobPostRepository;
    private final EmployerProfileRepository employerProfileRepository;
    private final ApplicationRepository applicationRepository;
    private final SavedJobRepository savedJobRepository;

    @Value("${app.frontend-url}")
    private String frontendUrl;

    public Page<JobSummaryDto> searchJobs(String keyword, String category, String location,
                                          String jobType, Integer salaryMin, Integer salaryMax,
                                          String experienceLevel, Boolean isRemote, Integer daysPosted,
                                          int page, int size) {
        return searchJobs(keyword, category, location, jobType, salaryMin, salaryMax,
                          experienceLevel, isRemote, daysPosted, page, size, null);
    }

    public Page<JobSummaryDto> searchJobs(String keyword, String category, String location,
                                          String jobType, Integer salaryMin, Integer salaryMax,
                                          String experienceLevel, Boolean isRemote, Integer daysPosted,
                                          int page, int size, User currentUser) {
        // Clamp and sanitize inputs
        page = Math.max(0, page);
        size = Math.min(Math.max(1, size), 50);
        if (keyword != null && keyword.length() > 100) keyword = keyword.substring(0, 100);
        if (salaryMin != null && salaryMax != null && salaryMin > salaryMax) {
            int tmp = salaryMin; salaryMin = salaryMax; salaryMax = tmp;
        }

        Pageable pageable = PageRequest.of(page, size, Sort.by("createdAt").descending());

        final String kw = keyword;
        final Integer sMin = salaryMin;
        final Integer sMax = salaryMax;

        Specification<JobPost> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            predicates.add(cb.equal(root.get("status"), JobStatus.ACTIVE));

            if (kw != null && !kw.isBlank()) {
                String like = "%" + kw.toLowerCase() + "%";
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("title")), like),
                        cb.like(cb.lower(root.get("description")), like),
                        cb.like(cb.lower(root.get("category")), like)
                ));
            }
            if (category != null && !category.isBlank()) {
                predicates.add(cb.equal(root.get("category"), category));
            }
            if (location != null && !location.isBlank()) {
                predicates.add(cb.like(cb.lower(root.get("location")), "%" + location.toLowerCase() + "%"));
            }
            if (jobType != null && !jobType.isBlank()) {
                try {
                    predicates.add(cb.equal(root.get("jobType"), JobType.valueOf(jobType)));
                } catch (IllegalArgumentException ignored) {}
            }
            if (sMin != null) {
                predicates.add(cb.or(
                    cb.isNull(root.get("salaryMin")),
                    cb.greaterThanOrEqualTo(root.get("salaryMax"), sMin)
                ));
            }
            if (sMax != null) {
                predicates.add(cb.or(
                    cb.isNull(root.get("salaryMax")),
                    cb.lessThanOrEqualTo(root.get("salaryMin"), sMax)
                ));
            }
            if (experienceLevel != null && !experienceLevel.isBlank()) {
                try {
                    predicates.add(cb.equal(root.get("experienceLevel"), ExperienceLevel.valueOf(experienceLevel)));
                } catch (IllegalArgumentException ignored) {}
            }
            if (Boolean.TRUE.equals(isRemote)) {
                predicates.add(cb.equal(root.get("remote"), true));
            }
            if (daysPosted != null && daysPosted > 0) {
                predicates.add(cb.greaterThanOrEqualTo(root.get("createdAt"),
                    LocalDateTime.now().minusDays(daysPosted)));
            }
            return cb.and(predicates.toArray(new Predicate[0]));
        };

        final User user = currentUser;
        return jobPostRepository.findAll(spec, pageable).map(j -> toSummary(j, user));
    }

    public JobDetailDto getJob(Long jobId) {
        JobPost job = jobPostRepository.findById(jobId)
                .filter(j -> j.getStatus() != JobStatus.DELETED)
                .orElseThrow(() -> new NotFoundException("Job not found."));
        return toDetail(job);
    }

    @Transactional
    public Map<String, Object> createJob(JobRequest req, User employer) {
        EmployerProfile ep = employerProfileRepository.findByUser(employer)
                .orElseThrow(() -> new ForbiddenException("Employer profile not found."));

        if (!req.isForceCreate()) {
            LocalDateTime since = LocalDateTime.now().minusDays(7);
            List<JobPost> dupes = jobPostRepository.findRecentDuplicates(
                    ep.getEmployerId(), req.getTitle(), req.getLocation() != null ? req.getLocation() : "", since);
            if (!dupes.isEmpty()) {
                JobPost existing = dupes.get(0);
                long daysAgo = java.time.temporal.ChronoUnit.DAYS.between(existing.getCreatedAt(), LocalDateTime.now());
                throw new ConflictException(
                        "You posted a similar job '" + existing.getTitle() + "' " + daysAgo + " days ago.",
                        Map.of("warning", true, "existingJobId", existing.getJobId()));
            }
        }

        JobPost job = buildJobPost(req, ep);
        jobPostRepository.save(job);
        return Map.of("jobId", job.getJobId(), "message", "Job posted successfully.");
    }

    @Transactional
    public void updateJob(Long jobId, JobRequest req, User employer) {
        JobPost job = getOwnedJob(jobId, employer);
        applyUpdates(job, req);
        jobPostRepository.save(job);
    }

    @Transactional
    public Map<String, Object> updateJobStatus(Long jobId, String status, User employer) {
        JobPost job = getOwnedJob(jobId, employer);
        try {
            job.setStatus(JobStatus.valueOf(status));
        } catch (IllegalArgumentException e) {
            throw new BadRequestException("Invalid status.");
        }
        jobPostRepository.save(job);
        return Map.of("jobId", job.getJobId(), "status", job.getStatus(), "message", "Job status updated.");
    }

    public Page<JobSummaryDto> getEmployerJobs(User employer, String status, int page, int size) {
        EmployerProfile ep = employerProfileRepository.findByUser(employer)
                .orElseThrow(() -> new ForbiddenException("Employer profile not found."));
        Pageable pageable = PageRequest.of(page, size, Sort.by("createdAt").descending());
        return jobPostRepository.findByEmployerEmployerIdAndStatusNot(ep.getEmployerId(), JobStatus.DELETED, pageable)
                .map(j -> toSummary(j, null));
    }

    public Page<ApplicationDto> getJobApplicants(Long jobId, User employer, String name, String status, int page, int size) {
        getOwnedJob(jobId, employer);
        Pageable pageable = PageRequest.of(page, size, Sort.by("appliedAt").descending());
        Application.ApplicationStatus appStatus = null;
        if (status != null && !status.isBlank()) {
            try { appStatus = Application.ApplicationStatus.valueOf(status); } catch (IllegalArgumentException ignored) {}
        }
        return applicationRepository.findByJobWithFilters(jobId, name, appStatus, pageable)
                .map(this::toApplicationDto);
    }

    private JobPost getOwnedJob(Long jobId, User employer) {
        JobPost job = jobPostRepository.findById(jobId)
                .orElseThrow(() -> new NotFoundException("Job not found."));
        EmployerProfile ep = employerProfileRepository.findByUser(employer)
                .orElseThrow(() -> new ForbiddenException("Employer profile not found."));
        if (!job.getEmployer().getEmployerId().equals(ep.getEmployerId())) {
            throw new ForbiddenException("You do not have permission to modify this job.");
        }
        return job;
    }

    private JobPost buildJobPost(JobRequest req, EmployerProfile employer) {
        JobPost job = new JobPost();
        job.setEmployer(employer);
        applyUpdates(job, req);
        return job;
    }

    private void applyUpdates(JobPost job, JobRequest req) {
        job.setTitle(req.getTitle());
        job.setDescription(req.getDescription());
        job.setCategory(req.getCategory());
        job.setLocation(req.getLocation());
        job.setSalaryRange(req.getSalaryRange());
        job.setSalaryMin(req.getSalaryMin());
        job.setSalaryMax(req.getSalaryMax());
        job.setRemote(req.isRemote());
        job.setClosingDate(req.getClosingDate());
        if (req.getJobType() != null) {
            try { job.setJobType(JobType.valueOf(req.getJobType())); } catch (IllegalArgumentException ignored) {}
        }
        if (req.getExperienceLevel() != null) {
            try { job.setExperienceLevel(ExperienceLevel.valueOf(req.getExperienceLevel())); } catch (IllegalArgumentException ignored) {}
        }
    }

    private JobSummaryDto toSummary(JobPost job, User currentUser) {
        EmployerProfile ep = job.getEmployer();
        String logoUrl = ep.getLogoFilePath() != null
                ? "/api/files/logos/" + ep.getEmployerId() + "/" + extractFilename(ep.getLogoFilePath())
                : null;
        Boolean isSaved = null;
        if (currentUser != null) {
            isSaved = savedJobRepository.existsByUserUserIdAndJobJobId(currentUser.getUserId(), job.getJobId());
        }
        return JobSummaryDto.builder()
                .jobId(job.getJobId())
                .title(job.getTitle())
                .companyName(ep.getCompanyName())
                .companyLogoUrl(logoUrl)
                .location(job.getLocation())
                .jobType(job.getJobType() != null ? job.getJobType().name() : null)
                .salaryRange(job.getSalaryRange())
                .salaryMin(job.getSalaryMin())
                .salaryMax(job.getSalaryMax())
                .experienceLevel(job.getExperienceLevel() != null ? job.getExperienceLevel().name() : null)
                .remote(job.isRemote())
                .category(job.getCategory())
                .closingDate(job.getClosingDate())
                .postedAt(job.getCreatedAt())
                .status(job.getStatus().name())
                .applicationCount(applicationRepository.countByEmployerId(ep.getEmployerId()))
                .isSaved(isSaved)
                .build();
    }

    private JobDetailDto toDetail(JobPost job) {
        EmployerProfile ep = job.getEmployer();
        String logoUrl = ep.getLogoFilePath() != null
                ? "/api/files/logos/" + ep.getEmployerId() + "/" + extractFilename(ep.getLogoFilePath())
                : null;
        return JobDetailDto.builder()
                .jobId(job.getJobId())
                .title(job.getTitle())
                .description(job.getDescription())
                .companyName(ep.getCompanyName())
                .companyLogoUrl(logoUrl)
                .companyDescription(ep.getCompanyDescription())
                .websiteUrl(ep.getWebsiteUrl())
                .location(job.getLocation())
                .jobType(job.getJobType() != null ? job.getJobType().name() : null)
                .salaryRange(job.getSalaryRange())
                .category(job.getCategory())
                .closingDate(job.getClosingDate())
                .postedAt(job.getCreatedAt())
                .status(job.getStatus().name())
                .build();
    }

    private ApplicationDto toApplicationDto(Application a) {
        ApplicantProfile ap = a.getApplicant().getApplicantProfile();
        String name = ap != null ? ap.getFirstName() + " " + ap.getLastName() : a.getApplicant().getEmail();
        String snippet = a.getCoverLetter() != null && a.getCoverLetter().length() > 100
                ? a.getCoverLetter().substring(0, 100) + "..."
                : a.getCoverLetter();
        return ApplicationDto.builder()
                .applicationId(a.getApplicationId())
                .jobId(a.getJob().getJobId())
                .jobTitle(a.getJob().getTitle())
                .companyName(a.getJob().getEmployer().getCompanyName())
                .appliedAt(a.getAppliedAt())
                .status(a.getStatus().name())
                .coverLetterSnippet(snippet)
                .applicantName(name)
                .applicantEmail(a.getApplicant().getEmail())
                .cvFilePath(a.getCvFilePath())
                .build();
    }

    private String extractFilename(String path) {
        if (path == null) return "";
        int idx = path.lastIndexOf('/');
        return idx >= 0 ? path.substring(idx + 1) : path;
    }
}
