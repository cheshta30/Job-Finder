package com.jsp.service;

import com.jsp.dto.response.ApplicationDto;
import com.jsp.entity.*;
import com.jsp.exception.*;
import com.jsp.repository.*;
import com.jsp.util.FileStorageService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.nio.file.Path;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class ApplicationService {

    private final ApplicationRepository applicationRepository;
    private final JobPostRepository jobPostRepository;
    private final EmployerProfileRepository employerProfileRepository;
    private final FileStorageService fileStorageService;
    private final EmailService emailService;

    @Transactional
    public Map<String, Object> submitApplication(Long jobId, String coverLetter, MultipartFile cvFile, User applicant) {
        JobPost job = jobPostRepository.findById(jobId)
                .filter(j -> j.getStatus() == JobPost.JobStatus.ACTIVE)
                .orElseThrow(() -> new NotFoundException("Job not found or no longer active."));

        if (applicationRepository.existsByJobJobIdAndApplicantUserId(jobId, applicant.getUserId())) {
            throw new ConflictException("You have already applied for this position.");
        }

        String cvPath = fileStorageService.storeCv(cvFile, applicant.getUserId());

        Application app = Application.builder()
                .job(job)
                .applicant(applicant)
                .cvFilePath(cvPath)
                .coverLetter(coverLetter)
                .status(Application.ApplicationStatus.SUBMITTED)
                .build();
        applicationRepository.save(app);

        ApplicantProfile ap = applicant.getApplicantProfile();
        String applicantName = ap != null ? ap.getFirstName() + " " + ap.getLastName() : applicant.getEmail();

        emailService.sendApplicationConfirmation(applicant.getEmail(), applicantName,
                job.getTitle(), job.getEmployer().getCompanyName(), app.getApplicationId());
        emailService.sendNewApplicationAlert(job.getEmployer().getUser().getEmail(),
                job.getEmployer().getCompanyName(), job.getTitle(), applicantName, jobId);

        return Map.of(
                "applicationId", app.getApplicationId(),
                "referenceNumber", "APP-2026-" + String.format("%05d", app.getApplicationId()),
                "message", "Application submitted successfully."
        );
    }

    public Page<ApplicationDto> getMyApplications(User applicant, int page, int size) {
        Pageable pageable = PageRequest.of(page, size, Sort.by("appliedAt").descending());
        return applicationRepository.findByApplicantUserId(applicant.getUserId(), pageable)
                .map(this::toDto);
    }

    @Transactional
    public void withdrawApplication(Long applicationId, User applicant) {
        Application app = applicationRepository
                .findByApplicationIdAndApplicantUserId(applicationId, applicant.getUserId())
                .orElseThrow(() -> new ForbiddenException("You do not have permission to withdraw this application."));

        if (app.getStatus() != Application.ApplicationStatus.SUBMITTED) {
            throw new BadRequestException("Only applications with status SUBMITTED can be withdrawn.");
        }

        app.setStatus(Application.ApplicationStatus.WITHDRAWN);
        applicationRepository.save(app);

        ApplicantProfile ap = applicant.getApplicantProfile();
        String applicantName = ap != null ? ap.getFirstName() + " " + ap.getLastName() : applicant.getEmail();
        emailService.sendWithdrawalNotification(
                app.getJob().getEmployer().getUser().getEmail(),
                app.getJob().getEmployer().getCompanyName(),
                app.getJob().getTitle(),
                applicantName);
    }

    @Transactional
    public ApplicationDto updateApplicationStatus(Long applicationId, String newStatus, User employer) {
        Application app = applicationRepository.findById(applicationId)
                .orElseThrow(() -> new NotFoundException("Application not found."));

        EmployerProfile ep = employerProfileRepository.findByUser(employer)
                .orElseThrow(() -> new ForbiddenException("Employer profile not found."));

        if (!app.getJob().getEmployer().getEmployerId().equals(ep.getEmployerId())) {
            throw new ForbiddenException("You can only update applications for your own jobs.");
        }

        Application.ApplicationStatus status;
        try {
            status = Application.ApplicationStatus.valueOf(newStatus);
        } catch (IllegalArgumentException e) {
            throw new BadRequestException("Invalid status.");
        }

        app.setStatus(status);
        applicationRepository.save(app);

        ApplicantProfile ap = app.getApplicant().getApplicantProfile();
        String applicantName = ap != null ? ap.getFirstName() + " " + ap.getLastName() : app.getApplicant().getEmail();
        emailService.sendStatusChangeNotification(
                app.getApplicant().getEmail(), applicantName,
                app.getJob().getTitle(), app.getJob().getEmployer().getCompanyName(),
                status.name());

        return toDto(app);
    }

    public Path getCvPath(Long applicationId, User employer) {
        Application app = applicationRepository.findById(applicationId)
                .orElseThrow(() -> new NotFoundException("Application not found."));

        EmployerProfile ep = employerProfileRepository.findByUser(employer)
                .orElseThrow(() -> new ForbiddenException("Employer profile not found."));

        if (!app.getJob().getEmployer().getEmployerId().equals(ep.getEmployerId())) {
            throw new ForbiddenException("You do not have permission to download this CV.");
        }

        String filePath = app.getCvFilePath();
        java.nio.file.Path path = java.nio.file.Paths.get(filePath);
        if (!java.nio.file.Files.exists(path)) throw new NotFoundException("CV file not found.");
        return path;
    }

    private ApplicationDto toDto(Application a) {
        ApplicantProfile ap = a.getApplicant().getApplicantProfile();
        String name = ap != null ? ap.getFirstName() + " " + ap.getLastName() : a.getApplicant().getEmail();
        String snippet = a.getCoverLetter() != null && a.getCoverLetter().length() > 100
                ? a.getCoverLetter().substring(0, 100) + "..." : a.getCoverLetter();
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
                .build();
    }
}
