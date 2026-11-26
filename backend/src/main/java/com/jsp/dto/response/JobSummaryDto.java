package com.jsp.dto.response;

import lombok.*;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Data @Builder @NoArgsConstructor @AllArgsConstructor
public class JobSummaryDto {
    private Long jobId;
    private String title;
    private String companyName;
    private String companyLogoUrl;
    private String location;
    private String jobType;
    private String salaryRange;
    private Integer salaryMin;
    private Integer salaryMax;
    private String experienceLevel;
    private boolean remote;
    private String category;
    private LocalDate closingDate;
    private LocalDateTime postedAt;
    private String status;
    private long applicationCount;
    private Boolean isSaved;
}
