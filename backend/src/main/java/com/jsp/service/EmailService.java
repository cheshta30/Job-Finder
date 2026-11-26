package com.jsp.service;

import com.jsp.entity.EmailLog;
import com.jsp.repository.EmailLogRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
@Slf4j
public class EmailService {

    private final JavaMailSender mailSender;
    private final EmailLogRepository emailLogRepository;

    @Value("${app.frontend-url}")
    private String frontendUrl;

    @Async
    public void sendVerificationEmail(String to, String firstName, String token) {
        String subject = "Welcome to Job Search Portal — please verify your email";
        String body = "Hi " + firstName + ",\n\n" +
                "Welcome to the Job Search Portal!\n\n" +
                "Please verify your email address:\n" +
                frontendUrl + "/verify?token=" + token + "\n\n" +
                "This link will expire in 24 hours.\n\n" +
                "If you did not create this account, please ignore this email.\n\n" +
                "The Job Search Portal Team";
        send(to, subject, body);
    }

    @Async
    public void sendPasswordResetEmail(String to, String token) {
        String subject = "Reset your password";
        String body = "Hi,\n\n" +
                "You requested a password reset for your Job Search Portal account.\n\n" +
                "Reset your password:\n" +
                frontendUrl + "/reset-password?token=" + token + "\n\n" +
                "This link will expire in 1 hour. If you did not request this, ignore this email.";
        send(to, subject, body);
    }

    @Async
    public void sendApplicationConfirmation(String to, String applicantName, String jobTitle, String companyName, Long applicationId) {
        String subject = "Application received: " + jobTitle;
        String body = "Hi " + applicantName + ",\n\n" +
                "Your application has been received successfully.\n\n" +
                "Job Title:  " + jobTitle + "\n" +
                "Company:    " + companyName + "\n" +
                "Reference:  APP-2026-" + String.format("%05d", applicationId) + "\n\n" +
                "Track your application status at:\n" +
                frontendUrl + "/applicant/applications\n\n" +
                "Good luck!";
        send(to, subject, body);
    }

    @Async
    public void sendNewApplicationAlert(String to, String companyName, String jobTitle, String applicantName, Long jobId) {
        String subject = "New application for " + jobTitle;
        String body = "Hi " + companyName + ",\n\n" +
                "You have a new application for your job posting.\n\n" +
                "Job:        " + jobTitle + "\n" +
                "Applicant:  " + applicantName + "\n\n" +
                "Review this application:\n" +
                frontendUrl + "/employer/jobs/" + jobId + "/applicants";
        send(to, subject, body);
    }

    @Async
    public void sendStatusChangeNotification(String to, String applicantName, String jobTitle, String companyName, String status) {
        String subject = "Your application status has been updated";
        String body = "Hi " + applicantName + ",\n\n" +
                "The status of your application has been updated.\n\n" +
                "Job Title:  " + jobTitle + "\n" +
                "Company:    " + companyName + "\n" +
                "New Status: " + status + "\n\n" +
                "View your applications:\n" +
                frontendUrl + "/applicant/applications";
        send(to, subject, body);
    }

    @Async
    public void sendEmployerApproved(String to, String companyName) {
        String subject = "Your account has been approved";
        String body = "Hi " + companyName + ",\n\n" +
                "Your employer account has been approved. You can now post jobs.\n\n" +
                "Log in now:\n" + frontendUrl + "/login";
        send(to, subject, body);
    }

    @Async
    public void sendEmployerRejected(String to, String companyName, String reason) {
        String subject = "Account registration outcome";
        String body = "Hi " + companyName + ",\n\n" +
                "We were unable to approve your employer account.\n\n" +
                "Reason: " + reason + "\n\n" +
                "If you believe this is an error, please contact us.";
        send(to, subject, body);
    }

    @Async
    public void sendWithdrawalNotification(String to, String companyName, String jobTitle, String applicantName) {
        String subject = "Application withdrawn: " + jobTitle;
        String body = "Hi " + companyName + ",\n\n" +
                "An applicant has withdrawn their application.\n\n" +
                "Job:       " + jobTitle + "\n" +
                "Applicant: " + applicantName;
        send(to, subject, body);
    }

    private void send(String to, String subject, String body) {
        EmailLog.EmailStatus status = EmailLog.EmailStatus.FAILED;
        try {
            SimpleMailMessage msg = new SimpleMailMessage();
            msg.setTo(to);
            msg.setSubject(subject);
            msg.setText(body);
            mailSender.send(msg);
            status = EmailLog.EmailStatus.SENT;
        } catch (Exception e) {
            log.error("Failed to send email to {}: {}", to, e.getMessage());
        } finally {
            EmailLog log = EmailLog.builder()
                    .recipientEmail(to)
                    .subject(subject)
                    .body(body)
                    .status(status)
                    .build();
            emailLogRepository.save(log);
        }
    }
}
