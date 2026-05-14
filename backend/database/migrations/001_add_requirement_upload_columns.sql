-- Migration: Add requirement upload columns to scholarship_applications
-- Run this if you get "Unknown column 'grades_upload' in 'field list'" error
-- Execute this file against your database (e.g. mysql -u user -p database < 001_add_requirement_upload_columns.sql)

ALTER TABLE scholarship_applications 
    ADD COLUMN grades_upload VARCHAR(500) NULL COMMENT 'AOLIS/RAO grades photo',
    ADD COLUMN evaluation_form_upload VARCHAR(500) NULL COMMENT 'Work evaluation form photo',
    ADD COLUMN convocation_grade_upload VARCHAR(500) NULL COMMENT 'Convocation grade photo';
