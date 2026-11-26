package com.jsp.repository;

import com.jsp.entity.EmployerProfile;
import com.jsp.entity.User;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import java.util.Optional;

public interface EmployerProfileRepository extends JpaRepository<EmployerProfile, Long> {
    Optional<EmployerProfile> findByUserUserId(Long userId);
    Optional<EmployerProfile> findByUser(User user);

    @Query("SELECT ep FROM EmployerProfile ep WHERE ep.user.status = 'PENDING'")
    Page<EmployerProfile> findPendingEmployers(Pageable pageable);

    @Query("SELECT COUNT(ep) FROM EmployerProfile ep WHERE ep.user.status = 'ACTIVE'")
    long countApprovedEmployers();
}
