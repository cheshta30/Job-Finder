package com.jsp.dto.response;

import lombok.*;
import java.time.LocalDateTime;
import java.util.List;

@Data @Builder @NoArgsConstructor @AllArgsConstructor
public class AiEvaluationDto {
    private Integer overallScore;
    private Integer skillsMatch;
    private Integer experienceMatch;
    private Integer communicationScore;
    private String recommendation;
    private String summary;
    private List<String> strengths;
    private List<String> gaps;
    private LocalDateTime evaluatedAt;
    private boolean cached;
}
