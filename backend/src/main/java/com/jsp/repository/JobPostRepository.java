package com.jsp.repository;

import com.jsp.entity.JobPost;
import com.jsp.entity.JobPost.JobStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.time.LocalDateTime;
import java.util.List;

public interface JobPostRepository extends JpaRepository<JobPost, Long>, JpaSpecificationExecutor<JobPost> {
    Page<JobPost> findByEmployerEmployerIdAndStatusNot(Long employerId, JobStatus status, Pageable pageable);

    @Query("SELECT COUNT(j) FROM JobPost j WHERE j.employer.employerId = :eid AND " +
           "LOWER(j.title) = LOWER(:title) AND LOWER(j.location) = LOWER(:location) AND " +
           "j.createdAt >= :since AND j.status != 'DELETED'")
    long countRecentDuplicates(@Param("eid") Long employerId, @Param("title") String title,
                               @Param("location") String location, @Param("since") LocalDateTime since);

    @Query("SELECT j FROM JobPost j WHERE j.employer.employerId = :eid AND " +
           "LOWER(j.title) = LOWER(:title) AND LOWER(j.location) = LOWER(:location) AND " +
           "j.createdAt >= :since AND j.status != 'DELETED'")
    List<JobPost> findRecentDuplicates(@Param("eid") Long employerId, @Param("title") String title,
                                       @Param("location") String location, @Param("since") LocalDateTime since);

    @Modifying
    @Query("UPDATE Application a SET a.status = 'CANCELLED' WHERE a.job.jobId = :jobId AND a.status = 'SUBMITTED'")
    int cancelApplicationsForJob(@Param("jobId") Long jobId);

    @Query("SELECT COUNT(j) FROM JobPost j WHERE j.status = 'ACTIVE'")
    long countActiveJobs();
}
