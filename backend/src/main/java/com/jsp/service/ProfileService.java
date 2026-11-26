package com.jsp.service;

import com.jsp.entity.*;
import com.jsp.exception.*;
import com.jsp.repository.*;
import com.jsp.util.FileStorageService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.util.*;

@Service
@RequiredArgsConstructor
public class ProfileService {

    private final ApplicantProfileRepository applicantProfileRepository;
    private final EmployerProfileRepository employerProfileRepository;
    private final FileStorageService fileStorageService;

    public Map<String, Object> getApplicantProfile(User user) {
        ApplicantProfile ap = applicantProfileRepository.findByUserUserId(user.getUserId())
                .orElseThrow(() -> new NotFoundException("Profile not found."));
        List<String> skills = ap.getSkills() != null && !ap.getSkills().isBlank()
                ? Arrays.asList(ap.getSkills().split(","))
                : Collections.emptyList();
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("userId", user.getUserId());
        result.put("firstName", ap.getFirstName());
        result.put("lastName", ap.getLastName());
        result.put("email", user.getEmail());
        result.put("headline", ap.getHeadline());
        result.put("summary", ap.getSummary());
        result.put("skills", skills);
        result.put("phone", ap.getPhone());
        result.put("location", ap.getLocation());
        result.put("hasCv", ap.getCvFilePath() != null);
        return result;
    }

    @Transactional
    public void updateApplicantProfile(User user, Map<String, Object> req) {
        ApplicantProfile ap = applicantProfileRepository.findByUserUserId(user.getUserId())
                .orElseThrow(() -> new NotFoundException("Profile not found."));
        if (req.containsKey("headline")) ap.setHeadline((String) req.get("headline"));
        if (req.containsKey("summary")) ap.setSummary((String) req.get("summary"));
        if (req.containsKey("phone")) ap.setPhone((String) req.get("phone"));
        if (req.containsKey("location")) ap.setLocation((String) req.get("location"));
        if (req.containsKey("skills")) {
            @SuppressWarnings("unchecked")
            List<String> skills = (List<String>) req.get("skills");
            ap.setSkills(skills != null ? String.join(",", skills) : null);
        }
        applicantProfileRepository.save(ap);
    }

    @Transactional
    public void uploadApplicantCv(User user, MultipartFile file) {
        ApplicantProfile ap = applicantProfileRepository.findByUserUserId(user.getUserId())
                .orElseThrow(() -> new NotFoundException("Profile not found."));
        String path = fileStorageService.storeCv(file, user.getUserId());
        ap.setCvFilePath(path);
        applicantProfileRepository.save(ap);
    }

    public Map<String, Object> getEmployerProfile(User user) {
        EmployerProfile ep = employerProfileRepository.findByUserUserId(user.getUserId())
                .orElseThrow(() -> new NotFoundException("Employer profile not found."));
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("employerId", ep.getEmployerId());
        result.put("companyName", ep.getCompanyName());
        result.put("companyDescription", ep.getCompanyDescription());
        result.put("websiteUrl", ep.getWebsiteUrl());
        result.put("registrationNumber", ep.getRegistrationNumber());
        result.put("approvedAt", ep.getApprovedAt());
        if (ep.getLogoFilePath() != null) {
            String fname = ep.getLogoFilePath().substring(ep.getLogoFilePath().lastIndexOf('/') + 1);
            result.put("logoUrl", "/api/files/logos/" + ep.getEmployerId() + "/" + fname);
        }
        return result;
    }

    @Transactional
    public void updateEmployerProfile(User user, Map<String, Object> req) {
        EmployerProfile ep = employerProfileRepository.findByUserUserId(user.getUserId())
                .orElseThrow(() -> new NotFoundException("Employer profile not found."));
        if (req.containsKey("companyDescription")) ep.setCompanyDescription((String) req.get("companyDescription"));
        if (req.containsKey("websiteUrl")) ep.setWebsiteUrl((String) req.get("websiteUrl"));
        employerProfileRepository.save(ep);
    }

    @Transactional
    public String uploadLogo(User user, MultipartFile file) {
        EmployerProfile ep = employerProfileRepository.findByUserUserId(user.getUserId())
                .orElseThrow(() -> new NotFoundException("Employer profile not found."));
        String path = fileStorageService.storeLogo(file, ep.getEmployerId());
        ep.setLogoFilePath(path);
        employerProfileRepository.save(ep);
        String fname = path.substring(path.lastIndexOf('/') + 1);
        return "/api/files/logos/" + ep.getEmployerId() + "/" + fname;
    }
}
