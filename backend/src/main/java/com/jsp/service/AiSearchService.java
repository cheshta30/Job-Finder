package com.jsp.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.jsp.dto.response.JobSearchParams;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
@Slf4j
public class AiSearchService {

    private final GeminiService geminiService;
    private final ObjectMapper objectMapper = new ObjectMapper();

    public JobSearchParams parseQuery(String query) {
        if (query == null || query.isBlank()) {
            return new JobSearchParams(null, null, null, null, null, null, null, null);
        }
        // Truncate safety
        String safeQuery = query.length() > 300 ? query.substring(0, 300) : query;

        String prompt = """
            Parse this job search query into structured filters. Return ONLY valid JSON with no markdown:
            {
              "keyword": "<extracted job title/skill keyword or null>",
              "category": "<one of: Information Technology, Engineering, Finance & Accounting, Marketing & Sales, Healthcare, Education, Customer Service, Design & Creative, Legal, Operations & Logistics — or null>",
              "location": "<city/region or null>",
              "jobType": "<FULL_TIME|PART_TIME|CONTRACT|INTERNSHIP or null>",
              "salaryMin": <integer in INR per year or null>,
              "salaryMax": <integer in INR per year or null>,
              "experienceLevel": "<ENTRY|MID|SENIOR or null>",
              "isRemote": <true|false or null>
            }
            Query: "%s"
            """.formatted(safeQuery);

        try {
            String raw = geminiService.call(prompt);
            String cleaned = raw.trim();
            if (cleaned.startsWith("```")) {
                cleaned = cleaned.replaceAll("^```[a-z]*\\n?", "").replaceAll("\\n?```$", "").trim();
            }
            JsonNode node = objectMapper.readTree(cleaned);
            return new JobSearchParams(
                textOrNull(node, "keyword"),
                textOrNull(node, "category"),
                textOrNull(node, "location"),
                textOrNull(node, "jobType"),
                intOrNull(node, "salaryMin"),
                intOrNull(node, "salaryMax"),
                textOrNull(node, "experienceLevel"),
                boolOrNull(node, "isRemote")
            );
        } catch (Exception e) {
            log.warn("AI search parse failed for query '{}': {}. Falling back to keyword.", safeQuery, e.getMessage());
            return new JobSearchParams(safeQuery, null, null, null, null, null, null, null);
        }
    }

    private String textOrNull(JsonNode n, String field) {
        JsonNode v = n.get(field);
        return (v == null || v.isNull()) ? null : v.asText().isBlank() ? null : v.asText();
    }

    private Integer intOrNull(JsonNode n, String field) {
        JsonNode v = n.get(field);
        return (v == null || v.isNull() || !v.isNumber()) ? null : v.asInt();
    }

    private Boolean boolOrNull(JsonNode n, String field) {
        JsonNode v = n.get(field);
        return (v == null || v.isNull()) ? null : v.asBoolean();
    }
}
