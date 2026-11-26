# Backend Implementation Plan
> Spring Boot 3 REST API | Java 17 | MySQL 8

---

## Project Setup

**Maven dependencies (pom.xml):**
```xml
spring-boot-starter-web
spring-boot-starter-security
spring-boot-starter-data-jpa
spring-boot-starter-mail
spring-boot-starter-validation
mysql-connector-j
io.jsonwebtoken:jjwt-api:0.12.x
io.jsonwebtoken:jjwt-impl:0.12.x
io.jsonwebtoken:jjwt-jackson:0.12.x
org.liquibase:liquibase-core
org.projectlombok:lombok
opencsv (for CSV export)
```

**application.yml (key sections):**
```yaml
server:
  port: 8080

spring:
  datasource:
    url: jdbc:mysql://localhost:3306/job_portal?useSSL=false&serverTimezone=UTC
    username: root
    password: secret
  jpa:
    hibernate:
      ddl-auto: validate
    show-sql: false
  liquibase:
    change-log: classpath:db/migration/V1__init.sql
  mail:
    host: localhost
    port: 1025
    protocol: smtp

app:
  jwt:
    secret: <256-bit-secret>
    access-expiry-ms: 900000       # 15 minutes
    refresh-expiry-ms: 604800000   # 7 days
  upload:
    base-dir: /var/jobportal/uploads
  frontend-url: http://localhost:5173
  cors:
    allowed-origins: http://localhost:5173
```

---

## Package Structure

```
com.jsp/
├── config/
│   ├── SecurityConfig.java
│   ├── CorsConfig.java
│   └── FileStorageConfig.java
├── controller/
│   ├── AuthController.java
│   ├── JobController.java
│   ├── ApplicationController.java
│   ├── ProfileController.java
│   ├── SavedJobController.java
│   ├── CategoryController.java
│   ├── AdminController.java
│   └── AccountController.java
├── service/
│   ├── UserService.java
│   ├── JobService.java
│   ├── ApplicationService.java
│   ├── ProfileService.java
│   ├── AdminService.java
│   ├── EmailService.java
│   ├── TokenService.java
│   ├── LoginAttemptService.java
│   └── FileStorageService.java
├── repository/
│   ├── UserRepository.java
│   ├── JobPostRepository.java
│   ├── ApplicationRepository.java
│   ├── ApplicantProfileRepository.java
│   ├── EmployerProfileRepository.java
│   ├── SavedJobRepository.java
│   ├── CategoryRepository.java
│   ├── EmailLogRepository.java
│   └── RefreshTokenRepository.java
├── entity/
│   ├── User.java
│   ├── ApplicantProfile.java
│   ├── EmployerProfile.java
│   ├── JobPost.java
│   ├── Application.java
│   ├── Category.java
│   ├── SavedJob.java
│   ├── EmailLog.java
│   └── RefreshToken.java
├── dto/
│   ├── request/
│   │   ├── RegisterApplicantRequest.java
│   │   ├── RegisterEmployerRequest.java
│   │   ├── LoginRequest.java
│   │   ├── ForgotPasswordRequest.java
│   │   ├── ResetPasswordRequest.java
│   │   ├── ChangePasswordRequest.java
│   │   ├── CreateJobRequest.java
│   │   ├── UpdateJobRequest.java
│   │   ├── UpdateApplicationStatusRequest.java
│   │   ├── UpdateApplicantProfileRequest.java
│   │   ├── UpdateEmployerProfileRequest.java
│   │   └── RejectEmployerRequest.java
│   └── response/
│       ├── AuthResponse.java
│       ├── UserResponse.java
│       ├── JobResponse.java
│       ├── JobDetailResponse.java
│       ├── ApplicationResponse.java
│       ├── ApplicantProfileResponse.java
│       ├── EmployerProfileResponse.java
│       ├── AdminStatsResponse.java
│       ├── AuditLogResponse.java
│       └── PagedResponse.java
├── security/
│   ├── JwtUtil.java
│   ├── JwtAuthFilter.java
│   └── UserDetailsServiceImpl.java
├── exception/
│   ├── GlobalExceptionHandler.java
│   ├── ResourceNotFoundException.java
│   ├── DuplicateApplicationException.java
│   ├── AccessDeniedException.java
│   └── InvalidTokenException.java
└── enums/
    ├── Role.java (APPLICANT, EMPLOYER, ADMIN)
    ├── UserStatus.java (PENDING, ACTIVE, SUSPENDED, REJECTED, DELETED)
    ├── JobType.java (FULL_TIME, PART_TIME, CONTRACT, INTERNSHIP)
    ├── JobStatus.java (ACTIVE, CLOSED, DELETED)
    └── ApplicationStatus.java (SUBMITTED, SHORTLISTED, INTERVIEW, OFFERED, REJECTED, WITHDRAWN, CANCELLED)
```

---

## Entities

### User
```java
@Entity @Table(name = "users")
public class User {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long userId;
    @Column(unique = true, nullable = false)
    private String email;
    @Column(nullable = false)
    private String passwordHash;
    @Enumerated(EnumType.STRING) @Column(nullable = false)
    private Role role;
    @Enumerated(EnumType.STRING) @Column(nullable = false)
    private UserStatus status;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    @OneToOne(mappedBy = "user", cascade = CascadeType.ALL)
    private ApplicantProfile applicantProfile;
    @OneToOne(mappedBy = "user", cascade = CascadeType.ALL)
    private EmployerProfile employerProfile;
}
```

### JobPost
```java
@Entity @Table(name = "job_posts")
public class JobPost {
    @Id @GeneratedValue
    private Long jobId;
    @ManyToOne @JoinColumn(name = "employer_id", nullable = false)
    private EmployerProfile employer;
    private String title;
    @Column(columnDefinition = "TEXT")
    private String description;
    private String category;
    private String location;
    @Enumerated(EnumType.STRING)
    private JobType jobType;
    private String salaryRange;
    private LocalDate closingDate;
    @Enumerated(EnumType.STRING)
    private JobStatus status;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
```

### Application
```java
@Entity @Table(name = "applications",
    uniqueConstraints = @UniqueConstraint(columnNames = {"job_id", "applicant_user_id"}))
public class Application {
    @Id @GeneratedValue
    private Long applicationId;
    @ManyToOne @JoinColumn(name = "job_id", nullable = false)
    private JobPost job;
    @ManyToOne @JoinColumn(name = "applicant_user_id", nullable = false)
    private User applicant;
    private String cvFilePath;
    @Column(columnDefinition = "TEXT")
    private String coverLetter;
    @Enumerated(EnumType.STRING)
    private ApplicationStatus status;
    private LocalDateTime appliedAt;
    private LocalDateTime updatedAt;
}
```

---

## Security Implementation

### SecurityConfig.java
```java
@Configuration @EnableWebSecurity @EnableMethodSecurity
public class SecurityConfig {

    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
        http
            .csrf(csrf -> csrf.disable())          // REST API: no CSRF needed
            .cors(cors -> cors.configurationSource(corsSource()))
            .sessionManagement(sm -> sm.sessionCreationPolicy(STATELESS))
            .authorizeHttpRequests(auth -> auth
                .requestMatchers("/api/auth/**").permitAll()
                .requestMatchers(GET, "/api/jobs", "/api/jobs/{id}").permitAll()
                .requestMatchers(GET, "/api/categories").permitAll()
                .requestMatchers("/api/applicant/**").hasRole("APPLICANT")
                .requestMatchers("/api/employer/**").hasRole("EMPLOYER")
                .requestMatchers("/api/admin/**").hasRole("ADMIN")
                .requestMatchers("/api/applications/**").authenticated()
                .requestMatchers("/api/saved-jobs/**").hasRole("APPLICANT")
                .requestMatchers("/api/account/**").authenticated()
                .anyRequest().authenticated()
            )
            .addFilterBefore(jwtAuthFilter, UsernamePasswordAuthenticationFilter.class);
        return http.build();
    }
}
```

### JwtUtil.java
- `generateAccessToken(UserDetails)` → 15-min signed JWT with sub=email, role claim
- `generateRefreshToken(UserDetails)` → 7-day signed JWT
- `validateToken(String)` → boolean
- `extractEmail(String)` → String
- Refresh token hash stored in `refresh_tokens` table for revocation

### LoginAttemptService.java
```java
// In-memory per-email attempt tracking
// Cache: Map<String, LoginAttemptEntry> (email → {count, windowStart})
// On failed login: increment count; if count >= 5 and within 15min window → lock
// On successful login: clear entry
// isBlocked(email): returns true if count >= 5 and windowStart within 15 min ago
// Lock is enforced by checking isBlocked() BEFORE Spring Security auth
```

---

## Auth Endpoints

### POST /api/auth/register
**Request:**
```json
{
  "role": "APPLICANT",
  "firstName": "Jane",
  "lastName": "Doe",
  "email": "jane@example.com",
  "password": "Secret123"
}
```
**Logic:**
1. Validate password policy (regex: `^(?=.*[A-Z])(?=.*\d).{8,}$`)
2. Check email uniqueness
3. BCrypt hash password (strength 12)
4. Create User with status=PENDING
5. Create ApplicantProfile (or EmployerProfile for employer) with basic data
6. Generate 24h email verification JWT, store hash
7. Send welcome email (FR-60)
8. Return 201 Created

**Employer registration extra fields:** companyName, registrationNumber → creates EmployerProfile

### GET /api/auth/verify?token=…
1. Parse and validate JWT token
2. Find user by email from token claims
3. Set user status ACTIVE
4. Return 200 with redirect hint `/login`

### POST /api/auth/login
**Request:** `{ email, password }`

**Logic:**
1. Check `loginAttemptService.isBlocked(email)` → 423 Locked if true
2. Load user, verify BCrypt
3. On failure: `loginAttemptService.recordFailure(email)` → 401
4. Check user status (PENDING → 403 "verify email", SUSPENDED → 403, EMPLOYER+PENDING_APPROVAL → 403)
5. On success: clear attempt record, generate access + refresh tokens
6. Store refresh token hash in DB
7. Return `{ accessToken, user: {id, email, role, name} }`

### POST /api/auth/refresh
1. Validate refresh token from request body or cookie
2. Look up hash in DB, check not revoked + not expired
3. Generate new access token
4. Return new access token

### POST /api/auth/logout
1. Revoke refresh token (mark revoked=true in DB)
2. Return 200

### POST /api/auth/forgot-password
1. Find user by email (always return 200 regardless of existence)
2. Generate 1h signed reset token, store hash + used=false
3. Send reset email (FR-64)

### POST /api/auth/reset-password
**Request:** `{ token, newPassword, confirmPassword }`
1. Validate token not expired + not used
2. BCrypt new password
3. Mark token as used
4. Revoke all refresh tokens for this user
5. Return 200

---

## Job Endpoints

### GET /api/jobs (public, paginated)
**Query params:** `keyword`, `category`, `location`, `jobType`, `minSalary`, `page` (0-based), `size` (default 10)

**JPA Specification pattern:**
```java
Specification<JobPost> spec = Specification
    .where(statusIs(ACTIVE))
    .and(keywordLike(keyword))      // LIKE %keyword% on title OR description
    .and(categoryIs(category))
    .and(locationLike(location))    // partial case-insensitive
    .and(jobTypeIs(jobType));
Page<JobPost> page = jobPostRepository.findAll(spec, pageable);
```

**Response:** `{ content: [JobResponse], totalElements, totalPages, page, size }`

### POST /api/jobs (EMPLOYER)
1. Get employer profile from authenticated user
2. Check duplicate: same employer, same title+location within 7 days → return 409 `{ warning: true }` (employer can re-POST with `forceCreate=true` param to override)
3. Save job with status=ACTIVE
4. Return 201 with job id

### PATCH /api/jobs/{id}/status (EMPLOYER, owner)
1. Verify job belongs to authenticated employer → 403 otherwise
2. Toggle between ACTIVE and CLOSED
3. Write audit log entry

### DELETE /api/admin/jobs/{id} (ADMIN)
1. Set job status=DELETED
2. Set all associated applications status=CANCELLED
3. Write audit log entry

---

## Application Endpoints

### POST /api/applications (APPLICANT, multipart)
**Form fields:** `jobId` (Long), `coverLetter` (String, optional), `cvFile` (MultipartFile)

1. Validate `cvFile`: must be `application/pdf`, max 5MB
2. Check no existing application for same job + user → 409 DuplicateApplicationException
3. Store CV file: `{uploadDir}/cvs/{userId}/{timestamp}_{filename}`
4. Save Application with status=SUBMITTED
5. Send confirmation email to applicant (FR-61)
6. Send alert email to employer (FR-62)
7. Return 201

### DELETE /api/applications/{id} (APPLICANT, owner, withdraw)
1. Verify application belongs to authenticated applicant
2. Verify status is SUBMITTED → 400 if not withdrawable
3. Set status=WITHDRAWN
4. Send email to employer (FR-32)
5. Return 200

### PATCH /api/applications/{id}/status (EMPLOYER, job owner)
**Request:** `{ status: "SHORTLISTED" | "INTERVIEW" | "OFFERED" | "REJECTED" }`
1. Verify employer owns the job associated with this application
2. Update status
3. Write audit log entry
4. Send status-change email to applicant (FR-63)
5. Return 200

### GET /api/applications/{id}/cv (EMPLOYER, job owner)
1. Verify employer owns the job
2. Stream file from filesystem
3. Return with `Content-Disposition: attachment; filename=cv.pdf`

---

## Profile Endpoints

### PUT /api/applicant/profile (APPLICANT)
**Request:** `{ headline, summary, skills, phone, location }`
- Note: `skills` stored as comma-separated VARCHAR on `applicant_profiles` (or separate skills table if needed — keep simple for v1)

### POST /api/applicant/profile/cv (APPLICANT, multipart)
1. Validate PDF ≤5MB
2. Delete old file if exists
3. Store at `{uploadDir}/cvs/{userId}/profile_cv.pdf`
4. Update `applicant_profiles.cv_file_path`

### PUT /api/employer/profile (EMPLOYER)
**Request:** `{ companyDescription, websiteUrl }`

### POST /api/employer/profile/logo (EMPLOYER, multipart)
1. Validate image ≤2MB
2. Store at `{uploadDir}/logos/{employerId}/{filename}`
3. Update `employer_profiles.logo_file_path`

---

## Admin Endpoints

### GET /api/admin/stats
```java
// Returns:
{
  totalUsers: long,
  usersByRole: { APPLICANT: n, EMPLOYER: n, ADMIN: n },
  activeJobs: long,
  applicationsThisMonth: long,
  newRegistrationsThisWeek: long,
  pendingEmployerApprovals: long
}
```

### PATCH /api/admin/employers/{id}/reject
**Request:** `{ reason: "..." }` (required)
1. Set employer user status = REJECTED
2. Send rejection email with reason
3. Write audit log

### GET /api/admin/users/export/csv
1. Stream CSV via `HttpServletResponse`
2. Columns: ID, Name, Email, Role, Status, Registration Date
3. Use OpenCSV or manual StringBuilder

### GET /api/admin/audit
Paginated + searchable audit log. Audit entries stored in a lightweight `audit_logs` table (not in original DB design but required for FR-55):
```sql
CREATE TABLE audit_logs (
    log_id BIGINT PRIMARY KEY AUTO_INCREMENT,
    actor_email VARCHAR(255) NOT NULL,
    action VARCHAR(100) NOT NULL,
    target_type VARCHAR(50),
    target_id BIGINT,
    details TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

---

## Email Service

```java
@Service
public class EmailService {
    @Autowired private JavaMailSender mailSender;
    @Autowired private EmailLogRepository emailLogRepository;

    private void send(String to, String subject, String body) {
        try {
            SimpleMailMessage msg = new SimpleMailMessage();
            msg.setTo(to); msg.setSubject(subject); msg.setText(body);
            mailSender.send(msg);
            logEmail(to, subject, body, "SENT");
        } catch (Exception e) {
            logEmail(to, subject, body, "FAILED");
        }
    }
    
    public void sendVerificationEmail(String to, String token) { ... }
    public void sendApplicationConfirmation(String to, String jobTitle, String refNum) { ... }
    public void sendNewApplicationAlert(String employerEmail, String applicantName, String jobTitle) { ... }
    public void sendStatusChangeNotification(String to, String jobTitle, ApplicationStatus newStatus) { ... }
    public void sendPasswordResetEmail(String to, String token) { ... }
    public void sendEmployerApproval(String to) { ... }
    public void sendEmployerRejection(String to, String reason) { ... }
    public void sendWithdrawalNotification(String employerEmail, String applicantName, String jobTitle) { ... }
}
```

---

## Error Handling

```java
@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<?> handleValidation(MethodArgumentNotValidException ex) {
        Map<String, String> errors = new HashMap<>();
        ex.getBindingResult().getFieldErrors()
            .forEach(e -> errors.put(e.getField(), e.getDefaultMessage()));
        return ResponseEntity.badRequest().body(Map.of("errors", errors));
    }

    @ExceptionHandler(ResourceNotFoundException.class)
    public ResponseEntity<?> handleNotFound(ResourceNotFoundException ex) {
        return ResponseEntity.status(404).body(Map.of("message", ex.getMessage()));
    }

    @ExceptionHandler(AccessDeniedException.class)
    public ResponseEntity<?> handleForbidden(...) { return 403; }

    @ExceptionHandler(DuplicateApplicationException.class)
    public ResponseEntity<?> handleDuplicate(...) { return 409; }
}
```

All error responses follow: `{ message: "...", status: 400 }`  
Validation errors: `{ errors: { fieldName: "error message" } }`

---

## Testing Strategy

### Unit Tests (JUnit 5 + Mockito)
Test all Service classes. Mock all repository calls. Target ≥70% line coverage (JaCoCo).

Key test cases:
- `UserService`: register validates password policy, duplicate email throws, BCrypt applied
- `JobService`: search builds correct spec, duplicate post detection logic
- `ApplicationService`: duplicate application rejected, withdraw only if SUBMITTED
- `LoginAttemptService`: lockout triggers at 5 failures, clears on success
- `EmailService`: verifies `emailLogRepository.save()` called on both SENT and FAILED

### Integration Tests (Testcontainers)
```java
@SpringBootTest
@Testcontainers
class JobSearchIT {
    @Container
    static MySQLContainer<?> mysql = new MySQLContainer<>("mysql:8.0");
    
    @Test void searchJobsByKeyword_returnsMatchingActiveJobs() { ... }
    @Test void applyTwice_returns409() { ... }
}
```

### JaCoCo Configuration (pom.xml)
```xml
<plugin>
    <groupId>org.jacoco</groupId>
    <artifactId>jacoco-maven-plugin</artifactId>
    <configuration>
        <rules>
            <rule>
                <element>BUNDLE</element>
                <limits>
                    <limit>
                        <counter>LINE</counter>
                        <value>COVEREDRATIO</value>
                        <minimum>0.70</minimum>
                    </limit>
                </limits>
            </rule>
        </rules>
    </configuration>
</plugin>
```
