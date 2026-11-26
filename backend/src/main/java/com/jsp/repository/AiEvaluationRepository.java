package com.jsp.repository;

import com.jsp.entity.AiEvaluation;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.transaction.annotation.Transactional;
import java.util.Optional;

public interface AiEvaluationRepository extends JpaRepository<AiEvaluation, Long> {
    Optional<AiEvaluation> findByApplicationApplicationId(Long applicationId);

    @Transactional
    void deleteByApplicationApplicationId(Long applicationId);
}
