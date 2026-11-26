package com.jsp.repository;

import com.jsp.entity.ApplicantProfile;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface ApplicantProfileRepository extends JpaRepository<ApplicantProfile, Long> {
    Optional<ApplicantProfile> findByUserUserId(Long userId);
}
