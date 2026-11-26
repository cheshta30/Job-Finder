# Database Schema Reference
> Source: KT_JSP_016-DD | MySQL 8.0 | utf8mb4 / utf8mb4_unicode_ci

---

## Liquibase Migration: V1__init.sql

```sql
-- ============================================================
-- users
-- ============================================================
CREATE TABLE users (
    user_id       BIGINT       NOT NULL AUTO_INCREMENT,
    email         VARCHAR(255) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role          ENUM('APPLICANT','EMPLOYER','ADMIN') NOT NULL DEFAULT 'APPLICANT',
    status        ENUM('PENDING','ACTIVE','SUSPENDED','REJECTED','DELETED') NOT NULL DEFAULT 'PENDING',
    created_at    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id),
    CONSTRAINT uq_users_email UNIQUE (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_users_role_status ON users (role, status);

-- ============================================================
-- applicant_profiles
-- ============================================================
CREATE TABLE applicant_profiles (
    profile_id  BIGINT       NOT NULL AUTO_INCREMENT,
    user_id     BIGINT       NOT NULL,
    first_name  VARCHAR(100) NOT NULL,
    last_name   VARCHAR(100) NOT NULL,
    headline    VARCHAR(255),
    summary     TEXT,
    skills      TEXT,                    -- comma-separated for v1
    cv_file_path VARCHAR(512),
    phone       VARCHAR(20),
    location    VARCHAR(255),
    updated_at  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (profile_id),
    CONSTRAINT uq_ap_user UNIQUE (user_id),
    CONSTRAINT fk_ap_user FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- employer_profiles
-- ============================================================
CREATE TABLE employer_profiles (
    employer_id         BIGINT       NOT NULL AUTO_INCREMENT,
    user_id             BIGINT       NOT NULL,
    company_name        VARCHAR(255) NOT NULL,
    company_description TEXT,
    logo_file_path      VARCHAR(512),
    website_url         VARCHAR(512),
    registration_number VARCHAR(100),
    approved_at         TIMESTAMP,
    PRIMARY KEY (employer_id),
    CONSTRAINT uq_ep_user UNIQUE (user_id),
    CONSTRAINT fk_ep_user FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- categories
-- ============================================================
CREATE TABLE categories (
    category_id INT          NOT NULL AUTO_INCREMENT,
    name        VARCHAR(100) NOT NULL,
    description TEXT,
    is_active   TINYINT(1)   NOT NULL DEFAULT 1,
    PRIMARY KEY (category_id),
    CONSTRAINT uq_category_name UNIQUE (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Seed categories
INSERT INTO categories (name) VALUES
    ('Information Technology'),
    ('Engineering'),
    ('Finance & Accounting'),
    ('Marketing & Sales'),
    ('Healthcare'),
    ('Education'),
    ('Customer Service'),
    ('Design & Creative'),
    ('Legal'),
    ('Operations & Logistics');

-- ============================================================
-- job_posts
-- ============================================================
CREATE TABLE job_posts (
    job_id       BIGINT       NOT NULL AUTO_INCREMENT,
    employer_id  BIGINT       NOT NULL,
    title        VARCHAR(255) NOT NULL,
    description  TEXT         NOT NULL,
    category     VARCHAR(100),
    location     VARCHAR(255),
    job_type     ENUM('FULL_TIME','PART_TIME','CONTRACT','INTERNSHIP'),
    salary_range VARCHAR(100),
    closing_date DATE,
    status       ENUM('ACTIVE','CLOSED','DELETED') NOT NULL DEFAULT 'ACTIVE',
    created_at   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (job_id),
    CONSTRAINT fk_job_employer FOREIGN KEY (employer_id)
        REFERENCES employer_profiles(employer_id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_jobs_status       ON job_posts (status);
CREATE INDEX idx_jobs_employer     ON job_posts (employer_id);
CREATE INDEX idx_jobs_category     ON job_posts (category);
CREATE INDEX idx_jobs_location     ON job_posts (location);
CREATE INDEX idx_jobs_closing_date ON job_posts (closing_date);

-- ============================================================
-- applications
-- ============================================================
CREATE TABLE applications (
    application_id   BIGINT NOT NULL AUTO_INCREMENT,
    job_id           BIGINT NOT NULL,
    applicant_user_id BIGINT NOT NULL,
    cv_file_path     VARCHAR(512) NOT NULL,
    cover_letter     TEXT,
    status           ENUM('SUBMITTED','SHORTLISTED','INTERVIEW','OFFERED',
                         'REJECTED','WITHDRAWN','CANCELLED')
                     NOT NULL DEFAULT 'SUBMITTED',
    applied_at       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (application_id),
    CONSTRAINT uq_application UNIQUE (job_id, applicant_user_id),
    CONSTRAINT fk_app_job  FOREIGN KEY (job_id)            REFERENCES job_posts(job_id),
    CONSTRAINT fk_app_user FOREIGN KEY (applicant_user_id) REFERENCES users(user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_app_applicant ON applications (applicant_user_id);
CREATE INDEX idx_app_job       ON applications (job_id);

-- ============================================================
-- saved_jobs
-- ============================================================
CREATE TABLE saved_jobs (
    user_id  BIGINT    NOT NULL,
    job_id   BIGINT    NOT NULL,
    saved_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id, job_id),
    CONSTRAINT fk_sj_user FOREIGN KEY (user_id) REFERENCES users(user_id)    ON DELETE CASCADE,
    CONSTRAINT fk_sj_job  FOREIGN KEY (job_id)  REFERENCES job_posts(job_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- email_logs
-- ============================================================
CREATE TABLE email_logs (
    log_id          BIGINT       NOT NULL AUTO_INCREMENT,
    recipient_email VARCHAR(255) NOT NULL,
    subject         VARCHAR(255) NOT NULL,
    body            TEXT         NOT NULL,
    status          ENUM('SENT','FAILED') NOT NULL,
    sent_at         TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (log_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- refresh_tokens  (not in original docs — required for JWT auth)
-- ============================================================
CREATE TABLE refresh_tokens (
    token_id   BIGINT       NOT NULL AUTO_INCREMENT,
    user_id    BIGINT       NOT NULL,
    token_hash VARCHAR(255) NOT NULL,
    expires_at TIMESTAMP    NOT NULL,
    revoked    TINYINT(1)   NOT NULL DEFAULT 0,
    created_at TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (token_id),
    CONSTRAINT uq_rt_hash UNIQUE (token_hash),
    CONSTRAINT fk_rt_user FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- audit_logs  (required for FR-55 — not in original DB design)
-- ============================================================
CREATE TABLE audit_logs (
    log_id      BIGINT       NOT NULL AUTO_INCREMENT,
    actor_email VARCHAR(255) NOT NULL,
    action      VARCHAR(100) NOT NULL,
    target_type VARCHAR(50),
    target_id   BIGINT,
    details     TEXT,
    created_at  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (log_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_audit_actor  ON audit_logs (actor_email);
CREATE INDEX idx_audit_action ON audit_logs (action);
CREATE INDEX idx_audit_time   ON audit_logs (created_at);

-- ============================================================
-- Seed admin user (password: Admin@1234 — change in production!)
-- BCrypt of "Admin@1234" at strength 12:
-- ============================================================
INSERT INTO users (email, password_hash, role, status)
VALUES ('admin@portal.com',
        '$2a$12$PLACEHOLDER_CHANGE_THIS_HASH',
        'ADMIN', 'ACTIVE');
```

---

## Entity Relationships Summary

```
users (1) ────────────── (1) applicant_profiles
users (1) ────────────── (1) employer_profiles
users (1) ────────────── (N) applications
users (1) ────────────── (N) saved_jobs (junction)
users (1) ────────────── (N) refresh_tokens

employer_profiles (1) ── (N) job_posts
job_posts (1) ─────────── (N) applications
job_posts (1) ─────────── (N) saved_jobs (junction)
```

---

## Enum Values Reference

| Enum | Values |
|---|---|
| `users.role` | APPLICANT, EMPLOYER, ADMIN |
| `users.status` | PENDING, ACTIVE, SUSPENDED, REJECTED, DELETED |
| `job_posts.job_type` | FULL_TIME, PART_TIME, CONTRACT, INTERNSHIP |
| `job_posts.status` | ACTIVE, CLOSED, DELETED |
| `applications.status` | SUBMITTED, SHORTLISTED, INTERVIEW, OFFERED, REJECTED, WITHDRAWN, CANCELLED |
| `email_logs.status` | SENT, FAILED |

---

## Application Status State Machine

```
                    ┌──────────┐
         submit     │          │
─────────────────► │ SUBMITTED │
                    │          │
                    └────┬─────┘
                         │  employer actions
            ┌────────────┼────────────┬──────────────────┐
            │            │            │                  │
            ▼            ▼            ▼                  ▼ applicant action
      ┌───────────┐ ┌──────────┐ ┌────────┐       ┌───────────┐
      │SHORTLISTED│ │INTERVIEW │ │REJECTED│       │ WITHDRAWN │
      └─────┬─────┘ └────┬─────┘ └────────┘       └───────────┘
            │            │
            │ employer   │ employer
            ▼            ▼
      ┌──────────┐ ┌────────┐
      │INTERVIEW │ │OFFERED │
      └──────────┘ └────────┘
                        │ admin deletes job
                        ▼
                  ┌──────────┐
                  │CANCELLED │
                  └──────────┘
```

---

## File Storage Layout

```
{uploadDir}/
├── cvs/
│   ├── {userId}/
│   │   ├── profile_cv.pdf            ← uploaded from profile page (FR-41)
│   │   └── 1700000000_resume.pdf     ← uploaded with specific application (FR-30)
└── logos/
    └── {employerId}/
        └── logo.png                  ← company logo (FR-42)
```

Configure in `application.yml`:
```yaml
app:
  upload:
    base-dir: /var/jobportal/uploads
```
