package com.jsp.entity;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "ai_evaluations")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class AiEvaluation {

    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long evalId;

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "application_id", nullable = false, unique = true)
    private Application application;

    @Column(nullable = false)
    private Integer overallScore;

    @Column(nullable = false)
    private Integer skillsMatch;

    @Column(nullable = false)
    private Integer experienceMatch;

    @Column(nullable = false)
    private Integer communicationScore;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Recommendation recommendation;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String summary;

    @Column(columnDefinition = "TEXT")
    private String strengths;

    @Column(columnDefinition = "TEXT")
    private String gaps;

    @Column(nullable = false, updatable = false)
    private LocalDateTime evaluatedAt;

    @PrePersist
    void prePersist() { evaluatedAt = LocalDateTime.now(); }

    public enum Recommendation { STRONG_HIRE, HIRE, MAYBE, NO_HIRE }
}
