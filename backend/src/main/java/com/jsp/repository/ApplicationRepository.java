package com.jsp.repository;

import com.jsp.entity.Application;
import com.jsp.entity.Application.ApplicationStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.time.LocalDateTime;
import java.util.Optional;

public interface ApplicationRepository extends JpaRepository<Application, Long> {
    boolean existsByJobJobIdAndApplicantUserId(Long jobId, Long applicantUserId);

    Optional<Application> findByApplicationIdAndApplicantUserId(Long applicationId, Long applicantUserId);

    Page<Application> findByApplicantUserId(Long applicantUserId, Pageable pageable);

    @Query("SELECT a FROM Application a WHERE a.job.jobId = :jobId AND " +
           "(:name IS NULL OR LOWER(CONCAT(a.applicant.applicantProfile.firstName, ' ', a.applicant.applicantProfile.lastName)) LIKE LOWER(CONCAT('%', :name, '%'))) AND " +
           "(:status IS NULL OR a.status = :status)")
    Page<Application> findByJobWithFilters(@Param("jobId") Long jobId, @Param("name") String name,
                                           @Param("status") ApplicationStatus status, Pageable pageable);

    @Query("SELECT COUNT(a) FROM Application a WHERE a.job.employer.employerId = :eid")
    long countByEmployerId(@Param("eid") Long employerId);

    @Query("SELECT COUNT(a) FROM Application a WHERE a.appliedAt >= :since")
    long countThisMonth(@Param("since") LocalDateTime since);
}
