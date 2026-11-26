package com.jsp.entity;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "employer_profiles")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class EmployerProfile {

    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long employerId;

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false, unique = true)
    private User user;

    @Column(nullable = false, length = 255)
    private String companyName;

    @Column(columnDefinition = "TEXT")
    private String companyDescription;

    @Column(length = 512)
    private String logoFilePath;

    @Column(length = 512)
    private String websiteUrl;

    @Column(length = 100)
    private String registrationNumber;

    private LocalDateTime approvedAt;
}
