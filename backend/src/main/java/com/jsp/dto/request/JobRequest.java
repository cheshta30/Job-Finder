package com.jsp.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;
import java.time.LocalDate;

@Data
public class JobRequest {
    @NotBlank(message = "Title is required.")
    @Size(max = 255)
    private String title;

    @NotBlank(message = "Description is required.")
    @Size(min = 50, message = "Description must be at least 50 characters.")
    private String description;

    private String category;
    private String location;
    private String jobType;
    private String salaryRange;
    private Integer salaryMin;
    private Integer salaryMax;
    private String experienceLevel;
    private boolean remote = false;
    private LocalDate closingDate;
    private boolean forceCreate = false;
}
