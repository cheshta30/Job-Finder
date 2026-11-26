package com.jsp.service;

import com.jsp.dto.request.*;
import com.jsp.dto.response.LoginResponse;
import com.jsp.entity.*;
import com.jsp.exception.*;
import com.jsp.repository.*;
import com.jsp.security.JwtUtil;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final ApplicantProfileRepository applicantProfileRepository;
    private final EmployerProfileRepository employerProfileRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtil jwtUtil;
    private final EmailService emailService;
    private final LoginAttemptService loginAttemptService;

    @Transactional
    public void register(RegisterRequest req) {
        if (userRepository.existsByEmail(req.getEmail())) {
            throw new ConflictException(null, java.util.Map.of(
                "errors", java.util.Map.of("email", "An account with this email address already exists.")));
        }

        User.Role role;
        try {
            role = User.Role.valueOf(req.getRole().toUpperCase());
        } catch (IllegalArgumentException e) {
            throw new BadRequestException("Invalid role.");
        }

        User.UserStatus status = (role == User.Role.EMPLOYER) ? User.UserStatus.PENDING : User.UserStatus.PENDING;

        User user = User.builder()
                .email(req.getEmail())
                .passwordHash(passwordEncoder.encode(req.getPassword()))
                .role(role)
                .status(status)
                .build();
        userRepository.save(user);

        if (role == User.Role.APPLICANT) {
            if (req.getFirstName() == null || req.getFirstName().isBlank())
                throw new BadRequestException("First name is required for applicants.");
            ApplicantProfile profile = ApplicantProfile.builder()
                    .user(user)
                    .firstName(req.getFirstName().trim())
                    .lastName(req.getLastName() != null ? req.getLastName().trim() : "")
                    .build();
            applicantProfileRepository.save(profile);
        } else if (role == User.Role.EMPLOYER) {
            if (req.getCompanyName() == null || req.getCompanyName().isBlank())
                throw new BadRequestException("Company name is required for employers.");
            EmployerProfile profile = EmployerProfile.builder()
                    .user(user)
                    .companyName(req.getCompanyName().trim())
                    .registrationNumber(req.getRegistrationNumber())
                    .build();
            employerProfileRepository.save(profile);
        }

        String verificationToken = generateVerificationToken(user);
        emailService.sendVerificationEmail(user.getEmail(),
                role == User.Role.APPLICANT ? req.getFirstName() : req.getCompanyName(),
                verificationToken);
    }

    @Transactional
    public void verifyEmail(String token) {
        String email = extractEmailFromVerificationToken(token);
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new BadRequestException("Verification link is invalid or has expired."));
        if (user.getStatus() != User.UserStatus.PENDING) {
            return; // Already verified
        }
        if (user.getRole() == User.Role.EMPLOYER) {
            user.setStatus(User.UserStatus.PENDING); // Stays pending until admin approves
        } else {
            user.setStatus(User.UserStatus.ACTIVE);
        }
        userRepository.save(user);
    }

    @Transactional
    public LoginResponse login(LoginRequest req) {
        if (loginAttemptService.isLocked(req.getEmail())) {
            throw new AccountLockedException("Account temporarily locked due to multiple failed attempts. Try again in 15 minutes.");
        }

        User user = userRepository.findByEmail(req.getEmail())
                .orElseThrow(() -> {
                    loginAttemptService.recordFailure(req.getEmail());
                    return new UnauthorizedException("Invalid email or password.");
                });

        if (!passwordEncoder.matches(req.getPassword(), user.getPasswordHash())) {
            loginAttemptService.recordFailure(req.getEmail());
            throw new UnauthorizedException("Invalid email or password.");
        }

        if (user.getStatus() == User.UserStatus.PENDING) {
            if (user.getRole() == User.Role.EMPLOYER) {
                throw new ForbiddenException("Your account is pending administrator approval.");
            }
            throw new ForbiddenException("Please verify your email address before logging in.");
        }
        if (user.getStatus() == User.UserStatus.SUSPENDED) {
            throw new ForbiddenException("Your account has been suspended. Contact support.");
        }
        if (user.getStatus() == User.UserStatus.REJECTED || user.getStatus() == User.UserStatus.DELETED) {
            throw new ForbiddenException("Your account is not active.");
        }

        loginAttemptService.resetAttempts(req.getEmail());

        String accessToken = jwtUtil.generateAccessToken(user.getEmail(), user.getRole().name());
        String refreshToken = jwtUtil.generateRefreshToken(user.getEmail());
        storeRefreshToken(user, refreshToken);

        String firstName = "";
        String lastName = "";
        if (user.getApplicantProfile() != null) {
            firstName = user.getApplicantProfile().getFirstName();
            lastName = user.getApplicantProfile().getLastName();
        } else if (user.getEmployerProfile() != null) {
            firstName = user.getEmployerProfile().getCompanyName();
        }

        return LoginResponse.builder()
                .accessToken(accessToken)
                .refreshToken(refreshToken)
                .user(LoginResponse.UserDto.builder()
                        .id(user.getUserId())
                        .email(user.getEmail())
                        .role(user.getRole().name())
                        .firstName(firstName)
                        .lastName(lastName)
                        .build())
                .build();
    }

    @Transactional
    public String refreshAccessToken(String rawRefreshToken) {
        if (!jwtUtil.isTokenValid(rawRefreshToken)) {
            throw new UnauthorizedException("Refresh token is invalid or expired.");
        }
        String hash = hashToken(rawRefreshToken);
        RefreshToken stored = refreshTokenRepository.findByTokenHash(hash)
                .orElseThrow(() -> new UnauthorizedException("Refresh token is invalid or expired."));
        if (stored.isRevoked() || stored.getExpiresAt().isBefore(LocalDateTime.now())) {
            throw new UnauthorizedException("Refresh token is invalid or expired.");
        }
        User user = stored.getUser();
        return jwtUtil.generateAccessToken(user.getEmail(), user.getRole().name());
    }

    @Transactional
    public void logout(String rawRefreshToken) {
        String hash = hashToken(rawRefreshToken);
        refreshTokenRepository.findByTokenHash(hash).ifPresent(rt -> {
            rt.setRevoked(true);
            refreshTokenRepository.save(rt);
        });
    }

    @Transactional
    public void forgotPassword(String email) {
        userRepository.findByEmail(email).ifPresent(user -> {
            String token = generatePasswordResetToken(user);
            emailService.sendPasswordResetEmail(email, token);
        });
        // Always return 200 — don't reveal account existence
    }

    @Transactional
    public void resetPassword(ResetPasswordRequest req) {
        if (!req.getNewPassword().equals(req.getConfirmPassword())) {
            throw new BadRequestException("Passwords do not match.");
        }
        String email = extractEmailFromResetToken(req.getToken());
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new BadRequestException("Reset link is invalid or has expired."));
        user.setPasswordHash(passwordEncoder.encode(req.getNewPassword()));
        userRepository.save(user);
        refreshTokenRepository.revokeAllByUserId(user.getUserId());
    }

    private void storeRefreshToken(User user, String rawToken) {
        String hash = hashToken(rawToken);
        java.util.Date expDate = jwtUtil.getExpiration(rawToken);
        LocalDateTime expiresAt = expDate.toInstant()
                .atZone(java.time.ZoneId.systemDefault())
                .toLocalDateTime();
        RefreshToken rt = RefreshToken.builder()
                .user(user)
                .tokenHash(hash)
                .expiresAt(expiresAt)
                .revoked(false)
                .build();
        refreshTokenRepository.save(rt);
    }

    private String hashToken(String token) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            byte[] digest = md.digest(token.getBytes(StandardCharsets.UTF_8));
            return Base64.getEncoder().encodeToString(digest);
        } catch (Exception e) {
            throw new RuntimeException("Token hashing failed", e);
        }
    }

    private String generateVerificationToken(User user) {
        // Simple signed token using JWT (24h)
        return jwtUtil.generateAccessToken(user.getEmail(), "VERIFY");
    }

    private String extractEmailFromVerificationToken(String token) {
        if (!jwtUtil.isTokenValid(token)) {
            throw new BadRequestException("Verification link is invalid or has expired.");
        }
        return jwtUtil.extractEmail(token);
    }

    private String generatePasswordResetToken(User user) {
        return jwtUtil.generateAccessToken(user.getEmail(), "RESET");
    }

    private String extractEmailFromResetToken(String token) {
        if (!jwtUtil.isTokenValid(token)) {
            throw new BadRequestException("Reset link is invalid or has expired.");
        }
        return jwtUtil.extractEmail(token);
    }
}
