package com.jsp.controller;

import com.jsp.entity.User;
import com.jsp.exception.*;
import com.jsp.repository.RefreshTokenRepository;
import com.jsp.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/account")
@RequiredArgsConstructor
public class AccountController {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final RefreshTokenRepository refreshTokenRepository;

    @PostMapping("/change-password")
    public ResponseEntity<Map<String, String>> changePassword(
            @RequestBody Map<String, String> req,
            @AuthenticationPrincipal User user) {
        String current = req.get("currentPassword");
        String newPass = req.get("newPassword");
        String confirm = req.get("confirmPassword");

        if (!passwordEncoder.matches(current, user.getPasswordHash())) {
            throw new BadRequestException("Current password is incorrect.");
        }
        if (!newPass.equals(confirm)) {
            throw new BadRequestException("Passwords do not match.");
        }
        if (!newPass.matches("^(?=.*[A-Z])(?=.*\\d).{8,}$")) {
            throw new BadRequestException("Password must be at least 8 characters with one uppercase letter and one digit.");
        }

        user.setPasswordHash(passwordEncoder.encode(newPass));
        userRepository.save(user);
        refreshTokenRepository.revokeAllByUserId(user.getUserId());

        return ResponseEntity.ok(Map.of("message", "Password changed. Please log in again."));
    }
}
