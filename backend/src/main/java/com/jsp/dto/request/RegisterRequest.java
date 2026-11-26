package com.jsp.dto.request;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import lombok.Data;

@Data
public class RegisterRequest {
    @NotBlank(message = "Role is required.")
    private String role; // APPLICANT or EMPLOYER

    // Applicant fields
    private String firstName;
    private String lastName;

    // Employer fields
    private String companyName;
    private String registrationNumber;

    @NotBlank(message = "Email is required.")
    @Email(message = "Please provide a valid email address.")
    private String email;

    @NotBlank(message = "Password is required.")
    @Pattern(regexp = "^(?=.*[A-Z])(?=.*\\d).{8,}$",
             message = "Password must be at least 8 characters with one uppercase letter and one digit.")
    private String password;
}
