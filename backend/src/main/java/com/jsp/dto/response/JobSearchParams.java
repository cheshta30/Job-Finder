package com.jsp.dto.response;

public record JobSearchParams(
    String keyword,
    String category,
    String location,
    String jobType,
    Integer salaryMin,
    Integer salaryMax,
    String experienceLevel,
    Boolean isRemote
) {}
