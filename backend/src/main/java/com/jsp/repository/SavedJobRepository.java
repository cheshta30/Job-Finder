package com.jsp.repository;

import com.jsp.entity.SavedJob;
import com.jsp.entity.SavedJobId;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.data.repository.query.Param;

public interface SavedJobRepository extends JpaRepository<SavedJob, SavedJobId> {
    boolean existsByUserUserIdAndJobJobId(Long userId, Long jobId);

    @Modifying
    @Transactional
    @Query("DELETE FROM SavedJob s WHERE s.user.userId = :uid AND s.job.jobId = :jid")
    void deleteByUserIdAndJobId(@Param("uid") Long userId, @Param("jid") Long jobId);

    @Query("SELECT s FROM SavedJob s WHERE s.user.userId = :uid AND s.job.status = 'ACTIVE'")
    Page<SavedJob> findByUserId(@Param("uid") Long userId, Pageable pageable);

    long countByUserUserId(Long userId);
}
