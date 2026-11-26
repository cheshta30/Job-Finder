package com.jsp.entity;

import java.io.Serializable;
import lombok.*;

@Getter @Setter @NoArgsConstructor @AllArgsConstructor @EqualsAndHashCode
public class SavedJobId implements Serializable {
    private Long user;
    private Long job;
}
