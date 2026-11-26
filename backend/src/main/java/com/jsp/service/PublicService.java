package com.jsp.service;

import com.jsp.dto.response.JobSummaryDto;
import com.jsp.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class PublicService {

    private final JobPostRepository jobPostRepository;
    private final EmployerProfileRepository employerProfileRepository;
    private final ApplicationRepository applicationRepository;
    private final CategoryRepository categoryRepository;
    private final UserRepository userRepository;
    private final JobService jobService;

    public Map<String, Object> getStats() {
        long totalJobs = jobPostRepository.countActiveJobs();
        long totalCompanies = employerProfileRepository.countApprovedEmployers();
        long totalApplications = applicationRepository.count();
        long totalApplicants = userRepository.countByRole(com.jsp.entity.User.Role.APPLICANT);

        List<JobSummaryDto> featured = jobService
            .searchJobs(null, null, null, null, null, null, null, null, null, 0, 6)
            .getContent();

        return Map.of(
            "totalJobs", totalJobs,
            "totalCompanies", totalCompanies,
            "totalApplications", totalApplications,
            "totalApplicants", totalApplicants,
            "featuredJobs", featured
        );
    }
}
