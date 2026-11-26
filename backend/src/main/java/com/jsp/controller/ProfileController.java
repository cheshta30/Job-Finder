package com.jsp.controller;

import com.jsp.entity.User;
import com.jsp.service.ProfileService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.*;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.Map;

@RestController
@RequiredArgsConstructor
public class ProfileController {

    private final ProfileService profileService;

    @GetMapping("/applicant/profile")
    public ResponseEntity<Map<String, Object>> getApplicantProfile(@AuthenticationPrincipal User user) {
        return ResponseEntity.ok(profileService.getApplicantProfile(user));
    }

    @PutMapping("/applicant/profile")
    public ResponseEntity<Map<String, String>> updateApplicantProfile(
            @RequestBody Map<String, Object> req,
            @AuthenticationPrincipal User user) {
        profileService.updateApplicantProfile(user, req);
        return ResponseEntity.ok(Map.of("message", "Profile updated successfully."));
    }

    @PostMapping(value = "/applicant/profile/cv", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<Map<String, String>> uploadCv(
            @RequestPart("cvFile") MultipartFile file,
            @AuthenticationPrincipal User user) {
        profileService.uploadApplicantCv(user, file);
        return ResponseEntity.ok(Map.of("message", "CV uploaded successfully."));
    }

    @GetMapping("/employer/profile")
    public ResponseEntity<Map<String, Object>> getEmployerProfile(@AuthenticationPrincipal User user) {
        return ResponseEntity.ok(profileService.getEmployerProfile(user));
    }

    @PutMapping("/employer/profile")
    public ResponseEntity<Map<String, String>> updateEmployerProfile(
            @RequestBody Map<String, Object> req,
            @AuthenticationPrincipal User user) {
        profileService.updateEmployerProfile(user, req);
        return ResponseEntity.ok(Map.of("message", "Company profile updated successfully."));
    }

    @PostMapping(value = "/employer/profile/logo", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<Map<String, String>> uploadLogo(
            @RequestPart("logoFile") MultipartFile file,
            @AuthenticationPrincipal User user) {
        String logoUrl = profileService.uploadLogo(user, file);
        return ResponseEntity.ok(Map.of("logoUrl", logoUrl, "message", "Logo uploaded successfully."));
    }
}
