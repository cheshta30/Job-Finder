--liquibase formatted sql

--changeset init:1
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

--changeset init:2
CREATE TABLE applicant_profiles (
    profile_id    BIGINT       NOT NULL AUTO_INCREMENT,
    user_id       BIGINT       NOT NULL,
    first_name    VARCHAR(100) NOT NULL,
    last_name     VARCHAR(100) NOT NULL,
    headline      VARCHAR(255),
    summary       TEXT,
    skills        TEXT,
    cv_file_path  VARCHAR(512),
    phone         VARCHAR(20),
    location      VARCHAR(255),
    updated_at    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (profile_id),
    CONSTRAINT uq_ap_user UNIQUE (user_id),
    CONSTRAINT fk_ap_user FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--changeset init:3
CREATE TABLE employer_profiles (
    employer_id         BIGINT       NOT NULL AUTO_INCREMENT,
    user_id             BIGINT       NOT NULL,
    company_name        VARCHAR(255) NOT NULL,
    company_description TEXT,
    logo_file_path      VARCHAR(512),
    website_url         VARCHAR(512),
    registration_number VARCHAR(100),
    approved_at         TIMESTAMP    NULL,
    PRIMARY KEY (employer_id),
    CONSTRAINT uq_ep_user UNIQUE (user_id),
    CONSTRAINT fk_ep_user FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--changeset init:4
CREATE TABLE categories (
    category_id INT          NOT NULL AUTO_INCREMENT,
    name        VARCHAR(100) NOT NULL,
    description TEXT,
    is_active   TINYINT(1)   NOT NULL DEFAULT 1,
    PRIMARY KEY (category_id),
    CONSTRAINT uq_category_name UNIQUE (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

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

--changeset init:5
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

--changeset init:6
CREATE TABLE applications (
    application_id    BIGINT       NOT NULL AUTO_INCREMENT,
    job_id            BIGINT       NOT NULL,
    applicant_user_id BIGINT       NOT NULL,
    cv_file_path      VARCHAR(512) NOT NULL,
    cover_letter      TEXT,
    status            ENUM('SUBMITTED','SHORTLISTED','INTERVIEW','OFFERED','REJECTED','WITHDRAWN','CANCELLED')
                      NOT NULL DEFAULT 'SUBMITTED',
    applied_at        TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at        TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (application_id),
    CONSTRAINT uq_application UNIQUE (job_id, applicant_user_id),
    CONSTRAINT fk_app_job  FOREIGN KEY (job_id)            REFERENCES job_posts(job_id),
    CONSTRAINT fk_app_user FOREIGN KEY (applicant_user_id) REFERENCES users(user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_app_applicant ON applications (applicant_user_id);
CREATE INDEX idx_app_job       ON applications (job_id);

--changeset init:7
CREATE TABLE saved_jobs (
    user_id  BIGINT    NOT NULL,
    job_id   BIGINT    NOT NULL,
    saved_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id, job_id),
    CONSTRAINT fk_sj_user FOREIGN KEY (user_id) REFERENCES users(user_id)    ON DELETE CASCADE,
    CONSTRAINT fk_sj_job  FOREIGN KEY (job_id)  REFERENCES job_posts(job_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--changeset init:8
CREATE TABLE email_logs (
    log_id          BIGINT       NOT NULL AUTO_INCREMENT,
    recipient_email VARCHAR(255) NOT NULL,
    subject         VARCHAR(255) NOT NULL,
    body            TEXT         NOT NULL,
    status          ENUM('SENT','FAILED') NOT NULL,
    sent_at         TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (log_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--changeset init:9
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

--changeset init:10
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

--changeset init:11
INSERT INTO users (email, password_hash, role, status)
VALUES ('admin@portal.com',
        '$2b$12$/SU9pj5ne8n.mp298kYn6e70aIW7t9ko2sfyDR661nRREvN2Rjth2',
        'ADMIN', 'ACTIVE');

--changeset init:12
INSERT INTO users (email, password_hash, role, status) VALUES
  ('techcorp@demo.com',   '$2b$12$/SU9pj5ne8n.mp298kYn6e70aIW7t9ko2sfyDR661nRREvN2Rjth2', 'EMPLOYER', 'ACTIVE'),
  ('designco@demo.com',   '$2b$12$/SU9pj5ne8n.mp298kYn6e70aIW7t9ko2sfyDR661nRREvN2Rjth2', 'EMPLOYER', 'ACTIVE'),
  ('fingroup@demo.com',   '$2b$12$/SU9pj5ne8n.mp298kYn6e70aIW7t9ko2sfyDR661nRREvN2Rjth2', 'EMPLOYER', 'ACTIVE'),
  ('healthinc@demo.com',  '$2b$12$/SU9pj5ne8n.mp298kYn6e70aIW7t9ko2sfyDR661nRREvN2Rjth2', 'EMPLOYER', 'ACTIVE'),
  ('edutech@demo.com',    '$2b$12$/SU9pj5ne8n.mp298kYn6e70aIW7t9ko2sfyDR661nRREvN2Rjth2', 'EMPLOYER', 'ACTIVE');

--changeset init:13
INSERT INTO employer_profiles (user_id, company_name, company_description, website_url, registration_number, approved_at) VALUES
  ((SELECT user_id FROM users WHERE email='techcorp@demo.com'),
   'TechCorp Solutions',
   'A leading software consultancy specializing in cloud infrastructure, DevOps, and enterprise application development. We work with Fortune 500 companies and high-growth startups.',
   'https://techcorp.demo', 'REG001', NOW()),
  ((SELECT user_id FROM users WHERE email='designco@demo.com'),
   'DesignCo Studio',
   'Award-winning UI/UX and digital product design studio. We craft intuitive, beautiful experiences for web, mobile, and emerging platforms.',
   'https://designco.demo', 'REG002', NOW()),
  ((SELECT user_id FROM users WHERE email='fingroup@demo.com'),
   'FinGroup Capital',
   'A diversified financial services group providing investment banking, wealth management, and corporate finance advisory across South Asia.',
   'https://fingroup.demo', 'REG003', NOW()),
  ((SELECT user_id FROM users WHERE email='healthinc@demo.com'),
   'HealthInc Technologies',
   'Healthcare technology company building AI-powered diagnostic tools and electronic health record systems for hospitals and clinics.',
   'https://healthinc.demo', 'REG004', NOW()),
  ((SELECT user_id FROM users WHERE email='edutech@demo.com'),
   'EduTech Academy',
   'EdTech platform serving 2 million+ learners with live courses, certifications, and career mentorship in technology and business.',
   'https://edutech.demo', 'REG005', NOW());

--changeset init:14
INSERT INTO job_posts (employer_id, title, description, category, location, job_type, salary_range, closing_date, status) VALUES
  ((SELECT employer_id FROM employer_profiles WHERE company_name='TechCorp Solutions'),
   'Senior React Developer',
   'We are looking for a Senior React Developer to join our product engineering team. You will lead the development of our customer-facing web applications, mentor junior engineers, and drive best practices in component architecture and testing. Required: 5+ years React, TypeScript, REST APIs, unit testing with Jest. Nice to have: GraphQL, AWS, micro-frontends.',
   'Information Technology', 'Bangalore, India', 'FULL_TIME', '₹18-25 LPA', '2027-03-01', 'ACTIVE'),

  ((SELECT employer_id FROM employer_profiles WHERE company_name='TechCorp Solutions'),
   'DevOps Engineer',
   'Join our infrastructure team to build and maintain CI/CD pipelines, Kubernetes clusters, and monitoring systems. You will drive automation, improve deployment reliability, and optimize cloud costs. Required: Kubernetes, Terraform, AWS/GCP, Prometheus/Grafana, 3+ years experience.',
   'Information Technology', 'Remote', 'FULL_TIME', '₹15-22 LPA', '2027-02-15', 'ACTIVE'),

  ((SELECT employer_id FROM employer_profiles WHERE company_name='TechCorp Solutions'),
   'Full Stack Intern',
   'A 6-month internship for final-year students passionate about web development. You will work alongside senior engineers building real features for production systems. Required: Java or Node.js basics, React or Vue.js, eagerness to learn.',
   'Information Technology', 'Remote', 'INTERNSHIP', '₹15-20k/month', '2027-01-31', 'ACTIVE'),

  ((SELECT employer_id FROM employer_profiles WHERE company_name='DesignCo Studio'),
   'Senior UI/UX Designer',
   'We are seeking a Senior UI/UX Designer who can own end-to-end product design — from user research and wireframes to high-fidelity prototypes and design systems. Required: Figma mastery, 4+ years UX experience, portfolio demonstrating mobile and web projects, user testing experience.',
   'Design & Creative', 'Mumbai, India', 'FULL_TIME', '₹12-18 LPA', '2027-02-28', 'ACTIVE'),

  ((SELECT employer_id FROM employer_profiles WHERE company_name='DesignCo Studio'),
   'Brand Designer (Contract)',
   'Short-term 3-month contract for a talented Brand Designer to help refresh our client''s visual identity system. Deliverables include logo variants, brand guidelines document, social media templates, and marketing collateral kit.',
   'Design & Creative', 'Mumbai, India', 'CONTRACT', '₹60-80k/month', '2027-01-20', 'ACTIVE'),

  ((SELECT employer_id FROM employer_profiles WHERE company_name='FinGroup Capital'),
   'Financial Analyst',
   'Join our investment research team as a Financial Analyst. You will perform valuation analysis, build financial models, monitor portfolio performance, and prepare reports for senior management. Required: CFA Level 1 or above, Excel/Python for data analysis, 2+ years in finance.',
   'Finance & Accounting', 'Delhi, India', 'FULL_TIME', '₹10-16 LPA', '2027-03-15', 'ACTIVE'),

  ((SELECT employer_id FROM employer_profiles WHERE company_name='FinGroup Capital'),
   'Chartered Accountant (Part-time)',
   'Part-time CA for GST compliance, tax advisory, and statutory audit support. Flexible hours, 20h/week. Ideal for a practicing CA looking for a steady retainer engagement.',
   'Finance & Accounting', 'Delhi, India', 'PART_TIME', '₹50-70k/month', '2027-02-10', 'ACTIVE'),

  ((SELECT employer_id FROM employer_profiles WHERE company_name='HealthInc Technologies'),
   'Java Backend Engineer',
   'Build scalable microservices powering our EHR platform used by 500+ hospitals. You will work on data pipelines, FHIR API integrations, and high-availability systems. Required: Java 17+, Spring Boot, PostgreSQL, 3+ years backend experience.',
   'Information Technology', 'Hyderabad, India', 'FULL_TIME', '₹14-20 LPA', '2027-03-10', 'ACTIVE'),

  ((SELECT employer_id FROM employer_profiles WHERE company_name='HealthInc Technologies'),
   'Product Manager – Healthcare',
   'Own the product roadmap for our diagnostic AI product line. Work closely with clinical experts, engineers, and business stakeholders to ship features that improve patient outcomes. Required: 3+ years PM experience, healthcare domain knowledge a strong plus.',
   'Healthcare', 'Hyderabad, India', 'FULL_TIME', '₹20-28 LPA', '2027-03-20', 'ACTIVE'),

  ((SELECT employer_id FROM employer_profiles WHERE company_name='EduTech Academy'),
   'Digital Marketing Manager',
   'Lead our performance marketing and growth initiatives across SEO, paid ads, email, and social media. You will manage a budget of ₹50L/month and a team of 4 specialists. Required: 4+ years digital marketing, strong analytics skills, edtech or consumer internet experience preferred.',
   'Marketing & Sales', 'Pune, India', 'FULL_TIME', '₹12-18 LPA', '2027-02-25', 'ACTIVE'),

  ((SELECT employer_id FROM employer_profiles WHERE company_name='EduTech Academy'),
   'Curriculum Developer – Technology',
   'Create industry-ready course content for our Python, Data Science, and Cloud Computing tracks. You will interview SMEs, write learning objectives, design exercises, and ensure content meets quality standards.',
   'Education', 'Remote', 'FULL_TIME', '₹8-12 LPA', '2027-03-05', 'ACTIVE'),

  ((SELECT employer_id FROM employer_profiles WHERE company_name='EduTech Academy'),
   'Sales Executive (B2B)',
   'Drive enterprise sales of our corporate learning subscriptions to HR teams and L&D managers. Target: ₹1Cr ARR per quarter. Required: 2+ years B2B SaaS sales, strong communication, Salesforce CRM experience.',
   'Marketing & Sales', 'Bangalore, India', 'FULL_TIME', '₹8-12 LPA + incentives', '2027-02-28', 'ACTIVE');

--changeset init:15
INSERT INTO users (email, password_hash, role, status) VALUES
  ('bob@test.com',   '$2b$12$/SU9pj5ne8n.mp298kYn6e70aIW7t9ko2sfyDR661nRREvN2Rjth2', 'APPLICANT', 'ACTIVE'),
  ('carol@test.com', '$2b$12$/SU9pj5ne8n.mp298kYn6e70aIW7t9ko2sfyDR661nRREvN2Rjth2', 'APPLICANT', 'ACTIVE');

INSERT INTO applicant_profiles (user_id, first_name, last_name, headline, summary, skills, phone, location) VALUES
  ((SELECT user_id FROM users WHERE email='bob@test.com'),
   'Bob', 'Smith',
   'Full Stack Developer | 4 Years Experience',
   'Passionate full-stack developer with hands-on experience in React, Spring Boot, and AWS. Looking for roles that allow me to build impactful products at scale.',
   'Java,Spring Boot,React,TypeScript,MySQL,AWS,Docker',
   '+91 9876543210', 'Bangalore, India'),
  ((SELECT user_id FROM users WHERE email='carol@test.com'),
   'Carol', 'Dias',
   'UI/UX Designer | Figma Expert',
   'Creative designer with 3 years experience crafting user-centered digital products. Strong portfolio in fintech and healthcare apps.',
   'Figma,Adobe XD,User Research,Prototyping,Design Systems',
   '+91 9123456789', 'Mumbai, India');

--changeset init:16
INSERT INTO audit_logs (actor_email, action, target_type, target_id, details, created_at) VALUES
  ('attacker99@suspect.com', 'LOGIN_FAILED', 'USER', NULL, 'Invalid credentials attempt', DATE_SUB(NOW(), INTERVAL 90 MINUTE)),
  ('attacker99@suspect.com', 'LOGIN_FAILED', 'USER', NULL, 'Invalid credentials attempt', DATE_SUB(NOW(), INTERVAL 89 MINUTE)),
  ('attacker99@suspect.com', 'LOGIN_FAILED', 'USER', NULL, 'Invalid credentials attempt', DATE_SUB(NOW(), INTERVAL 88 MINUTE)),
  ('attacker99@suspect.com', 'LOGIN_FAILED', 'USER', NULL, 'Invalid credentials attempt', DATE_SUB(NOW(), INTERVAL 87 MINUTE)),
  ('attacker99@suspect.com', 'LOGIN_FAILED', 'USER', NULL, 'Account locked after 5 failures', DATE_SUB(NOW(), INTERVAL 86 MINUTE)),
  ('spammer@bulk.com', 'JOB_CREATED', 'JOB', NULL, 'Bulk job post attempt #1', DATE_SUB(NOW(), INTERVAL 30 MINUTE)),
  ('spammer@bulk.com', 'JOB_CREATED', 'JOB', NULL, 'Bulk job post attempt #2', DATE_SUB(NOW(), INTERVAL 29 MINUTE)),
  ('spammer@bulk.com', 'JOB_CREATED', 'JOB', NULL, 'Bulk job post attempt #3', DATE_SUB(NOW(), INTERVAL 28 MINUTE)),
  ('spammer@bulk.com', 'JOB_CREATED', 'JOB', NULL, 'Bulk job post attempt #4', DATE_SUB(NOW(), INTERVAL 27 MINUTE)),
  ('spammer@bulk.com', 'JOB_CREATED', 'JOB', NULL, 'Bulk job post attempt #5', DATE_SUB(NOW(), INTERVAL 26 MINUTE)),
  ('spammer@bulk.com', 'JOB_CREATED', 'JOB', NULL, 'Bulk job post attempt #6', DATE_SUB(NOW(), INTERVAL 25 MINUTE)),
  ('reset-abuse@temp.com', 'PASSWORD_RESET_REQUESTED', 'USER', NULL, 'Repeated reset request #1', DATE_SUB(NOW(), INTERVAL 2 HOUR)),
  ('reset-abuse@temp.com', 'PASSWORD_RESET_REQUESTED', 'USER', NULL, 'Repeated reset request #2', DATE_SUB(NOW(), INTERVAL 115 MINUTE)),
  ('reset-abuse@temp.com', 'PASSWORD_RESET_REQUESTED', 'USER', NULL, 'Repeated reset request #3', DATE_SUB(NOW(), INTERVAL 110 MINUTE));

--changeset init:17
CREATE TABLE ai_evaluations (
    eval_id              BIGINT       NOT NULL AUTO_INCREMENT,
    application_id       BIGINT       NOT NULL,
    overall_score        INT,
    skills_match         INT,
    experience_match     INT,
    communication_score  INT,
    recommendation       ENUM('STRONG_HIRE','HIRE','MAYBE','NO_HIRE'),
    summary              TEXT,
    strengths            TEXT,
    gaps                 TEXT,
    evaluated_at         TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (eval_id),
    CONSTRAINT uq_eval_app UNIQUE (application_id),
    CONSTRAINT fk_eval_app FOREIGN KEY (application_id) REFERENCES applications(application_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--changeset init:18
ALTER TABLE job_posts
  ADD COLUMN salary_min       INT          NULL AFTER salary_range,
  ADD COLUMN salary_max       INT          NULL AFTER salary_min,
  ADD COLUMN experience_level ENUM('ENTRY','MID','SENIOR') NULL AFTER salary_max,
  ADD COLUMN is_remote        TINYINT(1)   NOT NULL DEFAULT 0 AFTER experience_level;

CREATE INDEX idx_jobs_salary_min ON job_posts (salary_min);
CREATE INDEX idx_jobs_exp_level  ON job_posts (experience_level);
CREATE INDEX idx_jobs_remote     ON job_posts (is_remote);

--changeset init:19
UPDATE job_posts SET
  salary_min = 1800000, salary_max = 2500000, experience_level = 'SENIOR', is_remote = 0
WHERE title = 'Senior React Developer';

UPDATE job_posts SET
  salary_min = 1500000, salary_max = 2200000, experience_level = 'MID', is_remote = 1
WHERE title = 'DevOps Engineer';

UPDATE job_posts SET
  salary_min = 180000, salary_max = 240000, experience_level = 'ENTRY', is_remote = 1
WHERE title = 'Full Stack Intern';

UPDATE job_posts SET
  salary_min = 1200000, salary_max = 1800000, experience_level = 'SENIOR', is_remote = 0
WHERE title = 'Senior UI/UX Designer';

UPDATE job_posts SET
  salary_min = 720000, salary_max = 960000, experience_level = 'MID', is_remote = 0
WHERE title = 'Brand Designer (Contract)';

UPDATE job_posts SET
  salary_min = 1000000, salary_max = 1600000, experience_level = 'MID', is_remote = 0
WHERE title = 'Financial Analyst';

UPDATE job_posts SET
  salary_min = 600000, salary_max = 840000, experience_level = 'MID', is_remote = 0
WHERE title = 'Chartered Accountant (Part-time)';

UPDATE job_posts SET
  salary_min = 1400000, salary_max = 2000000, experience_level = 'MID', is_remote = 0
WHERE title = 'Java Backend Engineer';

UPDATE job_posts SET
  salary_min = 2000000, salary_max = 2800000, experience_level = 'SENIOR', is_remote = 0
WHERE title = 'Product Manager – Healthcare';

UPDATE job_posts SET
  salary_min = 1200000, salary_max = 1800000, experience_level = 'SENIOR', is_remote = 0
WHERE title = 'Digital Marketing Manager';

UPDATE job_posts SET
  salary_min = 800000, salary_max = 1200000, experience_level = 'MID', is_remote = 1
WHERE title = 'Curriculum Developer – Technology';

UPDATE job_posts SET
  salary_min = 800000, salary_max = 1200000, experience_level = 'ENTRY', is_remote = 0
WHERE title = 'Sales Executive (B2B)';
