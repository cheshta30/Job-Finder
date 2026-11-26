package com.jsp.dto.response;

import lombok.*;
import java.time.LocalDateTime;

@Data @Builder @NoArgsConstructor @AllArgsConstructor
public class ApplicationDto {
    private Long applicationId;
    private Long jobId;
    private String jobTitle;
    private String companyName;
    private LocalDateTime appliedAt;
    private String status;
    private String coverLetterSnippet;
    private String applicantName;
    private String applicantEmail;
    private String cvFilePath;
    private AiEvaluationDto aiEvaluation;
}
