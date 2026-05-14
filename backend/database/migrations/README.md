# Database Migrations

Run migrations when you see errors like "Unknown column 'grades_upload' in 'field list'".

## 001_add_requirement_upload_columns.sql

Adds columns for requirement photo uploads to the scholarship applications table.

**How to run:**
```bash
# From project root, using MySQL CLI:
mysql -u YOUR_USERNAME -p YOUR_DATABASE_NAME < backend/database/migrations/001_add_requirement_upload_columns.sql

# Or run the SQL manually in your MySQL client (e.g., phpMyAdmin, MySQL Workbench)
```
