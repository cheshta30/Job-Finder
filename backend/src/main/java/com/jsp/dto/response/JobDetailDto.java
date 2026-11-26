package com.jsp.dto.response;

import lombok.*;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Data @Builder @NoArgsConstructor @AllArgsConstructor
public class JobDetailDto {
    private Long jobId;
    private String title;
    private String description;
    private String companyName;
    private String companyLogoUrl;
    private String companyDescription;
    private String websiteUrl;
    private String location;
    private String jobType;
    private String salaryRange;
    private String category;
    private LocalDate closingDate;
    private LocalDateTime postedAt;
    private String status;
    private long applicationCount;
}
