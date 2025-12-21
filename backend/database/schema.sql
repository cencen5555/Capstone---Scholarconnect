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
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    INDEX idx_email (email),
    INDEX idx_role (role)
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
    description TEXT NOT NULL,
    department VARCHAR(255) NOT NULL,
    requirements TEXT,
    deadline DATE,
    status ENUM('pending', 'finance_approved', 'approved', 'rejected') DEFAULT 'pending',
    submitted_by VARCHAR(255),
    created_by INT,
    applicants INT DEFAULT 0,
    finance_approved_by INT,
    finance_approved_at TIMESTAMP NULL,
    welfare_approved_by INT,
    welfare_approved_at TIMESTAMP NULL,
    rejection_reason TEXT,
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
