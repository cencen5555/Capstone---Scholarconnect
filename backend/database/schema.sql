-- ScholarConnect MySQL Database Schema
-- Run this script in MySQL Workbench to create the database and tables

-- Create database
CREATE DATABASE IF NOT EXISTS scholarconnect;
USE scholarconnect;

-- =====================================================
-- USERS TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS users (
    id INT PRIMARY KEY AUTO_INCREMENT,
    email VARCHAR(255) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    role ENUM('student', 'work_supervisor', 'student_welfare', 'finance_office', 'dsf', 'admin') DEFAULT 'student',
    full_name VARCHAR(255) NOT NULL,
    student_id VARCHAR(50),
    major VARCHAR(255),
    year_of_study VARCHAR(10),
    gpa DECIMAL(3,2),
    phone_number VARCHAR(20),
    department VARCHAR(255),
    is_approved BOOLEAN DEFAULT FALSE,
    approved_by INT NULL,
    approved_at TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    INDEX idx_email (email),
    INDEX idx_role (role),
    INDEX idx_is_approved (is_approved)
);

-- =====================================================
-- UPDATE EXISTING TABLE: Modify role ENUM to include new roles
-- Run this if table already exists with old ENUM values
-- =====================================================
ALTER TABLE users 
MODIFY COLUMN role ENUM('student', 'work_supervisor', 'student_welfare', 'finance_office', 'dsf', 'admin', 'department_head') DEFAULT 'student';

-- =====================================================
-- UPDATE JOBS TABLE: Add new columns and update status ENUM
-- Run these ALTER statements in MySQL Workbench if your jobs table already exists
-- =====================================================

-- =====================================================
-- MIGRATION SQL - Run these commands in MySQL Workbench
-- to update existing tables with new columns
-- =====================================================

-- Jobs table updates
-- ALTER TABLE jobs MODIFY COLUMN status ENUM('pending', 'finance_approved', 'approved', 'rejected') DEFAULT 'pending';
-- ALTER TABLE jobs ADD COLUMN finance_approved_by INT NULL;
-- ALTER TABLE jobs ADD COLUMN finance_approved_at TIMESTAMP NULL;
-- ALTER TABLE jobs ADD COLUMN welfare_approved_by INT NULL;
-- ALTER TABLE jobs ADD COLUMN welfare_approved_at TIMESTAMP NULL;
-- ALTER TABLE jobs ADD COLUMN rejection_reason TEXT NULL;
-- ALTER TABLE jobs ADD COLUMN job_analysis JSON NULL;

-- Applications table updates (if columns don't exist)
-- ALTER TABLE applications ADD COLUMN interview_notes TEXT NULL;
-- ALTER TABLE applications ADD COLUMN interviewed_by INT NULL;
-- ALTER TABLE applications ADD COLUMN interviewed_at TIMESTAMP NULL;
-- ALTER TABLE applications ADD COLUMN endorsed_to_supervisor INT NULL;
-- ALTER TABLE applications ADD COLUMN endorsed_at TIMESTAMP NULL;

-- Contracts table updates (if columns don't exist)
-- ALTER TABLE contracts ADD COLUMN allowed_units INT NULL;
-- ALTER TABLE contracts ADD COLUMN dsf_notes TEXT NULL;
-- ALTER TABLE contracts ADD COLUMN dsf_approved_by INT NULL;
-- ALTER TABLE contracts ADD COLUMN dsf_approved_at TIMESTAMP NULL;
-- ALTER TABLE contracts ADD COLUMN work_schedule TEXT NULL;
-- ALTER TABLE contracts ADD COLUMN supervisor_signature LONGTEXT NULL;

-- Applications table - add contract_created status
-- ALTER TABLE applications MODIFY COLUMN status ENUM('pending', 'interviewed', 'endorsed', 'contract_created', 'approved', 'rejected') DEFAULT 'pending';

-- =====================================================
-- STUDENT PROFILES TABLE MIGRATION
-- Run these if upgrading from older schema
-- =====================================================
-- ALTER TABLE student_profiles ADD COLUMN certifications JSON NULL;
-- ALTER TABLE student_profiles ADD COLUMN resume_data JSON NULL;
-- ALTER TABLE student_profiles DROP COLUMN resume_url;

-- =====================================================
-- ENDORSEMENT LETTERS TABLE MIGRATION
-- Run this if the endorsement_letters table doesn't exist
-- =====================================================
-- CREATE TABLE IF NOT EXISTS endorsement_letters (
--     id INT PRIMARY KEY AUTO_INCREMENT,
--     application_id INT NOT NULL UNIQUE,
--     supervisor_name VARCHAR(255) NOT NULL,
--     student_name VARCHAR(255) NOT NULL,
--     degree_program VARCHAR(255) NOT NULL,
--     department_name VARCHAR(255) NOT NULL,
--     welfare_officer_name VARCHAR(255) NOT NULL,
--     starting_month ENUM('January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December') NOT NULL,
--     letter_content TEXT NOT NULL,
--     created_by INT NOT NULL,
--     created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
--     updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
--     FOREIGN KEY (application_id) REFERENCES applications(id) ON DELETE CASCADE,
--     FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE CASCADE,
--     INDEX idx_application (application_id)
-- );

-- =====================================================
-- JOBS TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS jobs (
    id INT PRIMARY KEY AUTO_INCREMENT,
    title VARCHAR(255) NOT NULL,
    type ENUM('Internship', 'Part-time', 'Full-time', 'Contract') NOT NULL,
    description TEXT,
    department VARCHAR(255) NOT NULL,
    requirements TEXT,
    deadline DATE,
    status ENUM('pending', 'finance_approved', 'approved', 'rejected') DEFAULT 'pending',
    submitted_by VARCHAR(255),
    created_by INT,
    applicants INT DEFAULT 0,
    required_working_hours INT NULL,
    finance_approved_by INT,
    finance_approved_at TIMESTAMP NULL,
    welfare_approved_by INT,
    welfare_approved_at TIMESTAMP NULL,
    rejection_reason TEXT,
    job_analysis JSON NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
    FOREIGN KEY (finance_approved_by) REFERENCES users(id) ON DELETE SET NULL,
    FOREIGN KEY (welfare_approved_by) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_status (status),
    INDEX idx_department (department)
);

-- =====================================================
-- APPLICATIONS TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS applications (
    id INT PRIMARY KEY AUTO_INCREMENT,
    job_id INT NOT NULL,
    user_id INT NOT NULL,
    cover_letter TEXT,
    skills TEXT,
    experience TEXT,
    status ENUM('pending', 'interviewed', 'endorsed', 'approved', 'rejected') DEFAULT 'pending',
    interview_notes TEXT,
    interviewed_by INT,
    interviewed_at TIMESTAMP NULL,
    endorsed_to_supervisor INT,
    endorsed_at TIMESTAMP NULL,
    applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (job_id) REFERENCES jobs(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (interviewed_by) REFERENCES users(id) ON DELETE SET NULL,
    FOREIGN KEY (endorsed_to_supervisor) REFERENCES users(id) ON DELETE SET NULL,
    UNIQUE KEY unique_application (job_id, user_id),
    INDEX idx_status (status),
    INDEX idx_job (job_id),
    INDEX idx_user (user_id)
);

-- =====================================================
-- CONTRACTS TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS contracts (
    id INT PRIMARY KEY AUTO_INCREMENT,
    application_id INT NOT NULL,
    job_id INT NOT NULL,
    student_id INT NOT NULL,
    supervisor_id INT NOT NULL,
    working_hours INT NOT NULL,
    tasks TEXT NOT NULL,
    additional_terms TEXT,
    unit_load INT,
    allowed_units INT,
    start_date DATE,
    end_date DATE,
    status ENUM('pending_dsf', 'dsf_approved', 'active', 'completed', 'rejected') DEFAULT 'pending_dsf',
    dsf_notes TEXT,
    dsf_approved_by INT,
    dsf_approved_at TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (application_id) REFERENCES applications(id) ON DELETE CASCADE,
    FOREIGN KEY (job_id) REFERENCES jobs(id) ON DELETE CASCADE,
    FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (supervisor_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (dsf_approved_by) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_status (status),
    INDEX idx_student (student_id),
    INDEX idx_supervisor (supervisor_id)
);

-- =====================================================
-- HOURS REQUESTS TABLE (For additional working hours)
-- =====================================================
CREATE TABLE IF NOT EXISTS hours_requests (
    id INT PRIMARY KEY AUTO_INCREMENT,
    contract_id INT NOT NULL,
    additional_hours INT NOT NULL,
    reason TEXT NOT NULL,
    status ENUM('pending', 'approved', 'rejected') DEFAULT 'pending',
    reviewed_by INT,
    reviewed_at TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (contract_id) REFERENCES contracts(id) ON DELETE CASCADE,
    FOREIGN KEY (reviewed_by) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_status (status),
    INDEX idx_contract (contract_id)
);

-- =====================================================
-- ENDORSEMENT LETTERS TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS endorsement_letters (
    id INT PRIMARY KEY AUTO_INCREMENT,
    application_id INT NOT NULL UNIQUE,
    supervisor_name VARCHAR(255) NOT NULL,
    student_name VARCHAR(255) NOT NULL,
    degree_program VARCHAR(255) NOT NULL,
    department_name VARCHAR(255) NOT NULL,
    welfare_officer_name VARCHAR(255) NOT NULL,
    starting_month ENUM('January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December') NOT NULL,
    letter_content TEXT NOT NULL,
    created_by INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (application_id) REFERENCES applications(id) ON DELETE CASCADE,
    FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_application (application_id)
);

-- =====================================================
-- STUDENT PROFILES TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS student_profiles (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL UNIQUE,
    email VARCHAR(255) NOT NULL,
    name VARCHAR(255),
    phone VARCHAR(20),
    student_id VARCHAR(50),
    major VARCHAR(255),
    graduation_year VARCHAR(10),
    gpa VARCHAR(10),
    bio TEXT,
    skills JSON,
    experience JSON,
    education JSON,
    projects JSON,
    certifications JSON,
    linkedin VARCHAR(255),
    github VARCHAR(255),
    portfolio VARCHAR(255),
    profile_image TEXT,
    resume_data JSON,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_email (email)
);

-- =====================================================
-- INSERT HARDCODED USERS (Finance Office and DSF)
-- Password: test1234 (bcrypt hash)
-- =====================================================

-- Finance Office user (finance@aup.edu.ph / test1234)
INSERT INTO users (email, password, role, full_name, department) VALUES 
('finance@aup.edu.ph', '$2a$10$h3hFSdmodSS0sawKYgaDGOTwBg0x0MpsLdRrv0enY5ajXQqIP1w72', 'finance_office', 'Finance Office', 'Finance Department')
ON DUPLICATE KEY UPDATE role = 'finance_office';

-- Director of Student Finance (dsf@aup.edu.ph / test1234)
INSERT INTO users (email, password, role, full_name, department) VALUES 
('dsf@aup.edu.ph', '$2a$10$h3hFSdmodSS0sawKYgaDGOTwBg0x0MpsLdRrv0enY5ajXQqIP1w72', 'dsf', 'Director of Student Finance', 'Student Finance Office')
ON DUPLICATE KEY UPDATE role = 'dsf';

-- =====================================================
-- INSERT SAMPLE DATA (Optional - for testing)
-- =====================================================

-- Sample Work Supervisor (previously Department Head)
INSERT INTO users (email, password, role, full_name, department) VALUES 
('supervisor@aup.edu.ph', '$2a$10$h3hFSdmodSS0sawKYgaDGOTwBg0x0MpsLdRrv0enY5ajXQqIP1w72', 'work_supervisor', 'Dr. Work Supervisor', 'Computer Science')
ON DUPLICATE KEY UPDATE role = 'work_supervisor';

-- Sample Student Welfare
INSERT INTO users (email, password, role, full_name, department) VALUES 
('welfare@aup.edu.ph', '$2a$10$h3hFSdmodSS0sawKYgaDGOTwBg0x0MpsLdRrv0enY5ajXQqIP1w72', 'student_welfare', 'Student Welfare Officer', 'Student Welfare Office')
ON DUPLICATE KEY UPDATE role = 'student_welfare';

-- Sample Student
INSERT INTO users (email, password, role, full_name, student_id, major, year_of_study, gpa, phone_number) VALUES 
('student@aup.edu.ph', '$2a$10$h3hFSdmodSS0sawKYgaDGOTwBg0x0MpsLdRrv0enY5ajXQqIP1w72', 'student', 'John Student', '2024-00001', 'Computer Science', '3', 3.50, '09123456789')
ON DUPLICATE KEY UPDATE role = 'student';

-- =====================================================
-- USEFUL QUERIES FOR TESTING
-- =====================================================

-- View all users
-- SELECT id, email, role, full_name FROM users;

-- View all jobs with status
-- SELECT id, title, department, status, created_at FROM jobs;

-- View all applications with details
-- SELECT a.id, j.title as job, u.full_name as applicant, a.status 
-- FROM applications a 
-- JOIN jobs j ON a.job_id = j.id 
-- JOIN users u ON a.user_id = u.id;

-- View all contracts
-- SELECT c.id, u.full_name as student, j.title as job, c.working_hours, c.status
-- FROM contracts c
-- JOIN users u ON c.student_id = u.id
-- JOIN jobs j ON c.job_id = j.id;

-- =====================================================
-- PASSWORD RESET TOKENS TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS password_reset_tokens (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    token_hash VARCHAR(255) NOT NULL,
    expires_at TIMESTAMP NOT NULL,
    used_at TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_token_hash (token_hash),
    INDEX idx_user_id (user_id),
    INDEX idx_expires_at (expires_at)
);

-- Cleanup expired tokens (run periodically via cron or scheduled task)
-- DELETE FROM password_reset_tokens WHERE expires_at < NOW() OR used_at IS NOT NULL;

-- =====================================================
-- USER APPROVAL COLUMNS (Add to existing users table)
-- Student Welfare controls registration approval
-- Run these commands if your users table was created before this update:
-- =====================================================
ALTER TABLE users ADD COLUMN IF NOT EXISTS is_approved BOOLEAN DEFAULT FALSE;
ALTER TABLE users ADD COLUMN IF NOT EXISTS approved_by INT NULL;
ALTER TABLE users ADD COLUMN IF NOT EXISTS approved_at TIMESTAMP NULL;
ALTER TABLE users ADD INDEX IF NOT EXISTS idx_is_approved (is_approved);

-- Update existing hardcoded/system users to be approved by default
UPDATE users SET is_approved = TRUE WHERE role IN ('student_welfare', 'finance_office', 'dsf', 'admin');
UPDATE users SET is_approved = TRUE WHERE email IN ('finance@aup.edu.ph', 'dsf@aup.edu.ph', 'welfare@aup.edu.ph', 'supervisor@aup.edu.ph', 'student@aup.edu.ph');

-- =====================================================
-- WORK REQUIREMENTS TABLE
-- Finance Office settings for student work requirements
-- =====================================================
CREATE TABLE IF NOT EXISTS work_requirements (
    id INT PRIMARY KEY DEFAULT 1,
    target_working_students INT DEFAULT 100,
    required_hours_per_student INT DEFAULT 20,
    max_hours_per_week INT DEFAULT 40,
    min_hours_per_week INT DEFAULT 10,
    updated_by INT NULL,
    updated_at TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (updated_by) REFERENCES users(id) ON DELETE SET NULL
);

-- Insert default work requirements
INSERT INTO work_requirements (id, target_working_students, required_hours_per_student, max_hours_per_week, min_hours_per_week)
VALUES (1, 100, 20, 40, 10)
ON DUPLICATE KEY UPDATE id = id;

-- =====================================================
-- INTERVIEW SLOTS TABLE
-- Available time slots for Student Welfare interviews
-- =====================================================
CREATE TABLE IF NOT EXISTS interview_slots (
    id INT PRIMARY KEY AUTO_INCREMENT,
    slot_date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    max_appointments INT DEFAULT 1,
    is_available BOOLEAN DEFAULT TRUE,
    created_by INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_slot_date (slot_date),
    INDEX idx_available (is_available)
);

-- =====================================================
-- INTERVIEW APPOINTMENTS TABLE
-- Scheduled interviews between students and Student Welfare
-- =====================================================
CREATE TABLE IF NOT EXISTS interview_appointments (
    id INT PRIMARY KEY AUTO_INCREMENT,
    slot_id INT NOT NULL,
    student_id INT NOT NULL,
    application_id INT NULL,
    status ENUM('scheduled', 'completed', 'cancelled', 'no_show', 'rescheduled') DEFAULT 'scheduled',
    notes TEXT,
    reschedule_reason TEXT,
    scheduled_by INT NOT NULL,
    cancelled_by INT NULL,
    cancelled_at TIMESTAMP NULL,
    completed_at TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (slot_id) REFERENCES interview_slots(id) ON DELETE CASCADE,
    FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (application_id) REFERENCES applications(id) ON DELETE SET NULL,
    FOREIGN KEY (scheduled_by) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (cancelled_by) REFERENCES users(id) ON DELETE SET NULL,
    UNIQUE KEY unique_student_slot (slot_id, student_id),
    INDEX idx_student (student_id),
    INDEX idx_status (status),
    INDEX idx_slot (slot_id)
);

-- =====================================================
-- DAILY TIME RECORDS (DTR) TABLE
-- For tracking student work attendance
-- =====================================================
CREATE TABLE IF NOT EXISTS daily_time_records (
    id INT PRIMARY KEY AUTO_INCREMENT,
    contract_id INT NOT NULL,
    student_id INT NOT NULL,
    supervisor_id INT NOT NULL,
    record_date DATE NOT NULL,
    time_in TIME NULL,
    time_out TIME NULL,
    hours_worked DECIMAL(4,2) DEFAULT 0,
    status ENUM('present', 'absent', 'late', 'half_day', 'excused') DEFAULT 'present',
    remarks TEXT,
    approved_by INT NULL,
    approved_at TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (contract_id) REFERENCES contracts(id) ON DELETE CASCADE,
    FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (supervisor_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (approved_by) REFERENCES users(id) ON DELETE SET NULL,
    UNIQUE KEY unique_daily_record (contract_id, record_date),
    INDEX idx_student (student_id),
    INDEX idx_supervisor (supervisor_id),
    INDEX idx_date (record_date),
    INDEX idx_contract (contract_id)
);

-- =====================================================
-- STUDENT RFID CARDS TABLE
-- For storing RFID card assignments to students
-- =====================================================
CREATE TABLE IF NOT EXISTS student_rfid_cards (
    id INT PRIMARY KEY AUTO_INCREMENT,
    student_id INT NOT NULL,
    rfid_uid VARCHAR(50) NOT NULL UNIQUE,
    card_status ENUM('active', 'inactive', 'lost', 'replaced') DEFAULT 'active',
    assigned_by INT NOT NULL,
    assigned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    deactivated_at TIMESTAMP NULL,
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (assigned_by) REFERENCES users(id) ON DELETE CASCADE,
    UNIQUE KEY unique_active_card (student_id, card_status),
    INDEX idx_rfid_uid (rfid_uid),
    INDEX idx_student (student_id),
    INDEX idx_status (card_status)
);

-- =====================================================
-- DTR SCAN LOGS TABLE
-- Individual RFID scan events for detailed tracking
-- =====================================================
CREATE TABLE IF NOT EXISTS dtr_scan_logs (
    id INT PRIMARY KEY AUTO_INCREMENT,
    contract_id INT NOT NULL,
    student_id INT NOT NULL,
    supervisor_id INT NOT NULL,
    rfid_card_id INT NULL,
    record_date DATE NOT NULL,
    scan_type ENUM('time_in', 'time_out', 'break_out', 'break_in') NOT NULL,
    scan_time TIME NOT NULL,
    scan_timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    scanned_rfid VARCHAR(50) NULL,
    notes TEXT,
    
    FOREIGN KEY (contract_id) REFERENCES contracts(id) ON DELETE CASCADE,
    FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (supervisor_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (rfid_card_id) REFERENCES student_rfid_cards(id) ON DELETE SET NULL,
    INDEX idx_contract_date (contract_id, record_date),
    INDEX idx_student_date (student_id, record_date),
    INDEX idx_supervisor (supervisor_id),
    INDEX idx_scan_type (scan_type)
);

-- Add break time columns to daily_time_records if not exists
ALTER TABLE daily_time_records 
    ADD COLUMN IF NOT EXISTS break_out TIME NULL AFTER time_out,
    ADD COLUMN IF NOT EXISTS break_in TIME NULL AFTER break_out,
    ADD COLUMN IF NOT EXISTS break_duration DECIMAL(4,2) DEFAULT 0 AFTER break_in,
    ADD COLUMN IF NOT EXISTS rfid_card_id INT NULL AFTER break_duration,
    ADD COLUMN IF NOT EXISTS is_rfid_scanned BOOLEAN DEFAULT FALSE AFTER rfid_card_id;

-- =====================================================
-- SCHOLARSHIP APPLICATIONS TABLE
-- Enhanced Work Scholarship Program applications
-- =====================================================
CREATE TABLE IF NOT EXISTS scholarship_applications (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NULL,
    applicant_type ENUM('new', 'returning') NOT NULL,
    
    -- Personal Information
    full_name VARCHAR(255) NOT NULL,
    birthday DATE NOT NULL,
    gender ENUM('Male', 'Female') NOT NULL,
    contact_number VARCHAR(20) NOT NULL,
    email VARCHAR(255) NOT NULL,
    permanent_address TEXT NOT NULL,
    religion VARCHAR(100) NOT NULL,
    is_baptized ENUM('Yes', 'No', 'N/A') DEFAULT 'N/A',
    
    -- Educational Information (Common)
    course_of_study VARCHAR(255) NOT NULL,
    number_of_units INT NOT NULL,
    
    -- Educational Information (Returning only)
    year_level VARCHAR(50) NULL,
    cumulative_gpa DECIMAL(3,2) NULL,
    
    -- Work Experience (New)
    work_experience TEXT NULL,
    
    -- Work Experience (Returning)
    previous_department VARCHAR(255) NULL,
    work_supervisor VARCHAR(255) NULL,
    work_responsibilities TEXT NULL,
    
    -- Skills
    skills TEXT NULL,
    
    -- Financial Information (New only)
    receiving_other_aid ENUM('Yes', 'No') NULL,
    other_aid_details VARCHAR(255) NULL,
    why_applying TEXT NULL,
    
    -- File Uploads (New only - stored as JSON with file paths)
    certificate_of_indigency VARCHAR(500) NULL,
    recommendation_letter VARCHAR(500) NULL,
    medical_evaluation VARCHAR(500) NULL,
    psychological_test VARCHAR(500) NULL,
    
    -- Requirements Acknowledgment (Returning only - stored as JSON)
    acknowledged_requirements JSON NULL,
    
    -- DSF Commitment Approval (Returning only)
    dsf_commitment_status ENUM('pending', 'approved', 'rejected') DEFAULT 'pending',
    dsf_commitment_approved_by INT NULL,
    dsf_commitment_approved_at TIMESTAMP NULL,
    dsf_commitment_notes TEXT NULL,
    
    -- Application Status
    status ENUM('submitted', 'under_review', 'verified', 'incomplete', 'rejected', 'interview_scheduled', 'interviewed', 'accepted', 'orientation_pending', 'completed') DEFAULT 'submitted',
    
    -- Review by Student Welfare
    reviewed_by INT NULL,
    reviewed_at TIMESTAMP NULL,
    review_notes TEXT NULL,
    
    -- Interview
    interview_scheduled_at TIMESTAMP NULL,
    interview_notes TEXT NULL,
    interviewed_by INT NULL,
    interviewed_at TIMESTAMP NULL,
    
    -- Final Decision
    final_decision_by INT NULL,
    final_decision_at TIMESTAMP NULL,
    final_decision_notes TEXT NULL,
    
    -- Timestamps
    submitted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
    FOREIGN KEY (dsf_commitment_approved_by) REFERENCES users(id) ON DELETE SET NULL,
    FOREIGN KEY (reviewed_by) REFERENCES users(id) ON DELETE SET NULL,
    FOREIGN KEY (interviewed_by) REFERENCES users(id) ON DELETE SET NULL,
    FOREIGN KEY (final_decision_by) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_applicant_type (applicant_type),
    INDEX idx_status (status),
    INDEX idx_email (email),
    INDEX idx_dsf_status (dsf_commitment_status),
    INDEX idx_submitted_at (submitted_at)
);

-- =====================================================
-- SCHOLARSHIP DOCUMENTS TABLE
-- Stores uploaded documents for scholarship applications
-- =====================================================
CREATE TABLE IF NOT EXISTS scholarship_documents (
    id INT PRIMARY KEY AUTO_INCREMENT,
    application_id INT NOT NULL,
    document_type ENUM('certificate_of_indigency', 'recommendation_letter', 'medical_evaluation', 'psychological_test', 'other') NOT NULL,
    file_name VARCHAR(255) NOT NULL,
    file_path VARCHAR(500) NOT NULL,
    file_size INT NULL,
    mime_type VARCHAR(100) NULL,
    uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (application_id) REFERENCES scholarship_applications(id) ON DELETE CASCADE,
    INDEX idx_application (application_id),
    INDEX idx_document_type (document_type)
);

-- =====================================================
-- CONTRACT REQUESTS TABLE
-- For handling contract renewal, department transfer, and contract stop requests
-- Workflow: Student submits → Student Welfare reviews → Work Supervisor decides
-- =====================================================
CREATE TABLE IF NOT EXISTS contract_requests (
    id INT PRIMARY KEY AUTO_INCREMENT,
    contract_id INT NOT NULL,
    student_id INT NOT NULL,
    request_type ENUM('renewal', 'transfer', 'stop') NOT NULL,
    
    -- Common fields
    status ENUM('pending', 'welfare_approved', 'welfare_rejected', 'supervisor_approved', 'supervisor_rejected') DEFAULT 'pending',
    
    -- Renewal specific fields
    renewal_semester VARCHAR(50) NULL,
    renewal_school_year VARCHAR(20) NULL,
    preferred_schedule TEXT NULL,
    updated_information TEXT NULL,
    
    -- Transfer specific fields
    current_department VARCHAR(255) NULL,
    desired_department VARCHAR(255) NULL,
    transfer_reason TEXT NULL,
    
    -- Stop specific fields
    effective_date DATE NULL,
    stop_reason TEXT NULL,
    
    -- Student Welfare review
    welfare_reviewed_by INT NULL,
    welfare_reviewed_at TIMESTAMP NULL,
    welfare_notes TEXT NULL,
    
    -- Work Supervisor decision
    supervisor_reviewed_by INT NULL,
    supervisor_reviewed_at TIMESTAMP NULL,
    supervisor_notes TEXT NULL,
    
    -- Timestamps
    submitted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (contract_id) REFERENCES contracts(id) ON DELETE CASCADE,
    FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (welfare_reviewed_by) REFERENCES users(id) ON DELETE SET NULL,
    FOREIGN KEY (supervisor_reviewed_by) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_contract (contract_id),
    INDEX idx_student (student_id),
    INDEX idx_type (request_type),
    INDEX idx_status (status),
    INDEX idx_submitted_at (submitted_at)
);

-- =====================================================
-- MIGRATIONS - Add columns to existing tables
-- =====================================================
-- Run these if upgrading from an older version

-- Add required_working_hours column to jobs table (Finance sets this when approving)
-- This stores the required hours/week that Finance specifies when approving job requests
ALTER TABLE jobs ADD COLUMN IF NOT EXISTS required_working_hours INT NULL AFTER applicants;

-- Add max_workers column to jobs table (Work Supervisor specifies this in job analysis)
-- This stores the maximum number of workers/applicants allowed for this job
ALTER TABLE jobs ADD COLUMN IF NOT EXISTS max_workers INT DEFAULT 1 AFTER required_working_hours;

-- Add job_rate column to jobs table (Finance can set a custom rate per hour for specific jobs)
-- If NULL, the default rate from work_requirements will be used
ALTER TABLE jobs ADD COLUMN IF NOT EXISTS job_rate DECIMAL(10,2) NULL AFTER max_workers;

-- =====================================================
-- ADMIN AUDIT LOGS TABLE
-- For tracking all administrative actions
-- =====================================================
CREATE TABLE IF NOT EXISTS admin_audit_logs (
    id INT PRIMARY KEY AUTO_INCREMENT,
    admin_id INT NOT NULL,
    action VARCHAR(50) NOT NULL,
    target_type VARCHAR(50) NOT NULL,
    target_id INT NOT NULL,
    previous_data JSON NULL,
    new_data JSON NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (admin_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_action (action),
    INDEX idx_target (target_type, target_id),
    INDEX idx_admin (admin_id),
    INDEX idx_created (created_at)
);

-- =====================================================
-- INSERT ADMIN USER
-- Password: test1234 (bcrypt hash)
-- =====================================================
INSERT INTO users (email, password, role, full_name, department, is_approved) VALUES 
('admin@aup.edu.ph', '$2a$10$h3hFSdmodSS0sawKYgaDGOTwBg0x0MpsLdRrv0enY5ajXQqIP1w72', 'admin', 'System Administrator', 'IT Department', TRUE)
ON DUPLICATE KEY UPDATE role = 'admin';

-- =====================================================
-- INSERT SSO USER (Student Success Office)
-- Password: test1234 (bcrypt hash)
-- =====================================================
INSERT INTO users (email, password, role, full_name, department, is_approved) VALUES 
('sso@aup.edu.ph', '$2a$10$h3hFSdmodSS0sawKYgaDGOTwBg0x0MpsLdRrv0enY5ajXQqIP1w72', 'sso', 'Student Success Office', 'Student Success Office', TRUE)
ON DUPLICATE KEY UPDATE role = 'sso';

-- =====================================================
-- UPDATE USERS TABLE: Add SSO role
-- =====================================================
ALTER TABLE users 
MODIFY COLUMN role ENUM('student', 'work_supervisor', 'student_welfare', 'finance_office', 'dsf', 'admin', 'department_head', 'sso') DEFAULT 'student';

-- =====================================================
-- UPDATE SCHOLARSHIP_APPLICATIONS TABLE: Add new requirement fields
-- For returning students workflow
-- =====================================================
ALTER TABLE scholarship_applications 
    ADD COLUMN IF NOT EXISTS grades_upload VARCHAR(500) NULL COMMENT 'AOLIS/RAO grades photo',
    ADD COLUMN IF NOT EXISTS evaluation_form_upload VARCHAR(500) NULL COMMENT 'Work evaluation form photo',
    ADD COLUMN IF NOT EXISTS convocation_grade_upload VARCHAR(500) NULL COMMENT 'Convocation grade photo',
    ADD COLUMN IF NOT EXISTS psych_test_upload VARCHAR(500) NULL COMMENT 'Psychological test result',
    ADD COLUMN IF NOT EXISTS sso_approval_status ENUM('pending', 'approved', 'rejected') DEFAULT 'pending' COMMENT 'SSO approval for policy adherence',
    ADD COLUMN IF NOT EXISTS sso_approved_by INT NULL,
    ADD COLUMN IF NOT EXISTS sso_approved_at TIMESTAMP NULL,
    ADD COLUMN IF NOT EXISTS sso_notes TEXT NULL,
    ADD COLUMN IF NOT EXISTS dsf_sent_at TIMESTAMP NULL COMMENT 'When DSF approval was requested',
    ADD COLUMN IF NOT EXISTS sso_sent_at TIMESTAMP NULL COMMENT 'When SSO approval was requested',
    ADD COLUMN IF NOT EXISTS requirements_step INT DEFAULT 0 COMMENT 'Current step in requirements flow';

ALTER TABLE scholarship_applications 
    ADD FOREIGN KEY (sso_approved_by) REFERENCES users(id) ON DELETE SET NULL;

-- =====================================================
-- APPLICATION STATUS UPDATE: Add 'cancelled' status
-- For students to withdraw/cancel their applications
-- =====================================================
ALTER TABLE applications 
MODIFY COLUMN status ENUM('pending', 'interviewed', 'endorsed', 'approved', 'rejected', 'cancelled') DEFAULT 'pending';

-- =====================================================
-- DTR JOB DONE COLUMN
-- For tracking what work was done on each day
-- =====================================================
ALTER TABLE daily_time_records 
    ADD COLUMN IF NOT EXISTS job_done TEXT NULL COMMENT 'Description of work done by student',
    ADD COLUMN IF NOT EXISTS job_done_updated_by INT NULL COMMENT 'Who last updated the job_done field',
    ADD COLUMN IF NOT EXISTS job_done_updated_at TIMESTAMP NULL COMMENT 'When job_done was last updated';

ALTER TABLE daily_time_records 
    ADD FOREIGN KEY (job_done_updated_by) REFERENCES users(id) ON DELETE SET NULL;

-- =====================================================
-- DTR EDIT LOGS TABLE
-- For transparency - logs all edits and approvals by supervisor
-- =====================================================
CREATE TABLE IF NOT EXISTS dtr_edit_logs (
    id INT PRIMARY KEY AUTO_INCREMENT,
    dtr_id INT NOT NULL COMMENT 'The daily_time_records entry that was modified',
    contract_id INT NOT NULL,
    student_id INT NOT NULL,
    edited_by INT NOT NULL COMMENT 'The supervisor who made the edit',
    action_type ENUM('create', 'edit_time', 'edit_hours', 'edit_job_done', 'approve', 'unapprove') NOT NULL,
    field_changed VARCHAR(50) NULL COMMENT 'Which field was changed',
    old_value TEXT NULL COMMENT 'Previous value before edit',
    new_value TEXT NULL COMMENT 'New value after edit',
    notes TEXT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (dtr_id) REFERENCES daily_time_records(id) ON DELETE CASCADE,
    FOREIGN KEY (contract_id) REFERENCES contracts(id) ON DELETE CASCADE,
    FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (edited_by) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_dtr (dtr_id),
    INDEX idx_student (student_id),
    INDEX idx_contract (contract_id),
    INDEX idx_edited_by (edited_by),
    INDEX idx_action_type (action_type),
    INDEX idx_created_at (created_at)
);