package com.jsp.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.jsp.dto.response.AiEvaluationDto;
import com.jsp.entity.*;
import com.jsp.exception.*;
import com.jsp.repository.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.text.PDFTextStripper;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.io.File;
import java.util.Collections;
import java.util.List;

@Service
@RequiredArgsConstructor
@Slf4j
public class AiEvaluationService {

    private final ApplicationRepository applicationRepository;
    private final EmployerProfileRepository employerProfileRepository;
    private final AiEvaluationRepository aiEvaluationRepository;
    private final GeminiService geminiService;

    private final ObjectMapper objectMapper = new ObjectMapper();

    @Transactional
    public AiEvaluationDto evaluate(Long applicationId, User employer, boolean force) {
        Application application = applicationRepository.findById(applicationId)
                .orElseThrow(() -> new NotFoundException("Application not found."));

        EmployerProfile ep = employerProfileRepository.findByUser(employer)
                .orElseThrow(() -> new ForbiddenException("Employer profile not found."));

        if (!application.getJob().getEmployer().getEmployerId().equals(ep.getEmployerId())) {
            throw new ForbiddenException("You do not have permission to evaluate this application.");
        }

        if (application.getCvFilePath() == null || application.getCvFilePath().isBlank()) {
            throw new BadRequestException("No CV uploaded for this applicant.");
        }

        // Return cached result if available and not forced
        if (!force) {
            return aiEvaluationRepository.findByApplicationApplicationId(applicationId)
                    .map(e -> toDto(e, true))
                    .orElseGet(() -> doEvaluate(application, ep));
        }

        // Force: delete existing cache
        aiEvaluationRepository.deleteByApplicationApplicationId(applicationId);
        return doEvaluate(application, ep);
    }

    private AiEvaluationDto doEvaluate(Application application, EmployerProfile ep) {
        String cvText = extractCvText(application.getCvFilePath());

        String jobTitle = application.getJob().getTitle();
        String jobDesc = application.getJob().getDescription();
        if (jobDesc == null) jobDesc = "No description provided.";

        String prompt = """
                You are an expert HR recruiter. Evaluate this candidate's fit for the job.
                Return ONLY valid JSON (no markdown) with this exact structure:
                {
                  "overallScore": <0-100>,
                  "skillsMatch": <0-100>,
                  "experienceMatch": <0-100>,
                  "communicationScore": <0-100>,
                  "recommendation": "<STRONG_HIRE|HIRE|MAYBE|NO_HIRE>",
                  "summary": "<2-3 sentence evaluation summary>",
                  "strengths": ["<strength1>", "<strength2>", "<strength3>"],
                  "gaps": ["<gap1>", "<gap2>"]
                }

                JOB TITLE: %s
                JOB DESCRIPTION:
                %s

                CANDIDATE CV TEXT:
                %s
                """.formatted(jobTitle, jobDesc, cvText);

        String raw = geminiService.call(prompt);
        String cleaned = raw.trim();
        if (cleaned.startsWith("```")) {
            cleaned = cleaned.replaceAll("(?s)^```[a-z]*\\n?", "").replaceAll("\\n?```$", "").trim();
        }

        try {
            JsonNode node = objectMapper.readTree(cleaned);
            List<String> strengths = parseStringList(node, "strengths");
            List<String> gaps = parseStringList(node, "gaps");

            AiEvaluation eval = AiEvaluation.builder()
                    .application(application)
                    .overallScore(node.path("overallScore").asInt(0))
                    .skillsMatch(node.path("skillsMatch").asInt(0))
                    .experienceMatch(node.path("experienceMatch").asInt(0))
                    .communicationScore(node.path("communicationScore").asInt(0))
                    .recommendation(parseRecommendation(node.path("recommendation").asText("MAYBE")))
                    .summary(node.path("summary").asText(""))
                    .strengths(objectMapper.writeValueAsString(strengths))
                    .gaps(objectMapper.writeValueAsString(gaps))
                    .build();

            aiEvaluationRepository.save(eval);
            return toDto(eval, false);
        } catch (Exception e) {
            log.error("Failed to parse Gemini evaluation response: {}", e.getMessage());
            throw new RuntimeException("AI evaluation failed to parse response. Please retry.");
        }
    }

    private String extractCvText(String cvFilePath) {
        File file = new File(cvFilePath);
        if (!file.exists()) {
            throw new BadRequestException("CV file not found. The applicant may need to re-upload their CV.");
        }
        try (PDDocument doc = Loader.loadPDF(file)) {
            String text = new PDFTextStripper().getText(doc);
            if (text == null || text.trim().length() < 50) {
                throw new BadRequestException("CV file not readable or is an image-only PDF.");
            }
            return text.length() > 8000 ? text.substring(0, 8000) : text;
        } catch (BadRequestException e) {
            throw e;
        } catch (Exception e) {
            log.error("Failed to extract PDF text from {}: {}", cvFilePath, e.getMessage());
            throw new BadRequestException("CV file could not be processed. Please ensure it is a valid PDF.");
        }
    }

    private AiEvaluationDto toDto(AiEvaluation eval, boolean cached) {
        return AiEvaluationDto.builder()
                .overallScore(eval.getOverallScore())
                .skillsMatch(eval.getSkillsMatch())
                .experienceMatch(eval.getExperienceMatch())
                .communicationScore(eval.getCommunicationScore())
                .recommendation(eval.getRecommendation().name())
                .summary(eval.getSummary())
                .strengths(parseJsonList(eval.getStrengths()))
                .gaps(parseJsonList(eval.getGaps()))
                .evaluatedAt(eval.getEvaluatedAt())
                .cached(cached)
                .build();
    }

    private List<String> parseStringList(JsonNode node, String field) {
        try {
            JsonNode arr = node.get(field);
            if (arr == null || arr.isNull() || !arr.isArray()) return Collections.emptyList();
            return objectMapper.convertValue(arr, new TypeReference<List<String>>() {});
        } catch (Exception e) {
            return Collections.emptyList();
        }
    }

    private List<String> parseJsonList(String json) {
        if (json == null || json.isBlank()) return Collections.emptyList();
        try {
            return objectMapper.readValue(json, new TypeReference<List<String>>() {});
        } catch (Exception e) {
            return Collections.emptyList();
        }
    }

    private AiEvaluation.Recommendation parseRecommendation(String value) {
        try {
            return AiEvaluation.Recommendation.valueOf(value);
        } catch (Exception e) {
            return AiEvaluation.Recommendation.MAYBE;
        }
    }
}
