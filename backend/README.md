# ScholarConnect Backend API

Backend API server for ScholarConnect - AUP Working Student Management System.

## Requirements

- Node.js (v16 or higher)
- MySQL Server (MySQL Workbench)

## Setup Instructions

### 1. Install MySQL

1. Download and install MySQL Server from https://dev.mysql.com/downloads/mysql/
2. Install MySQL Workbench from https://dev.mysql.com/downloads/workbench/
3. During installation, set a root password (remember this!)

### 2. Create Database

1. Open MySQL Workbench
2. Connect to your local MySQL server
3. Open the file `database/schema.sql`
4. Execute the entire script (click the lightning bolt icon ⚡)

This will create:
- `scholarconnect` database
- `users` table
- `jobs` table
- `applications` table
- `student_profiles` table
- Sample data for testing

### 3. Configure Environment

1. Create a `.env` file in this `backend` folder:

```env
# MySQL Database Configuration
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_mysql_password_here
DB_NAME=scholarconnect

# Server Configuration
PORT=3000

# JWT Secret (change this to a secure random string)
JWT_SECRET=your_super_secret_jwt_key_change_this_in_production
JWT_EXPIRES_IN=7d
```

2. Replace `your_mysql_password_here` with your actual MySQL root password

### 4. Install Dependencies

```bash
cd backend
npm install
```

### 5. Start the Server

Development mode (with auto-restart):
```bash
npm run dev
```

Production mode:
```bash
npm start
```

The server will start at `http://localhost:3000`

### 6. Test the API

Open a browser and go to:
```
http://localhost:3000/api/health
```

You should see:
```json
{
  "status": "OK",
  "message": "ScholarConnect API is running"
}
```

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user
- `POST /api/auth/logout` - Logout user

### Users
- `GET /api/users/email/:email` - Get user by email
- `PUT /api/users/:id` - Update user

### Jobs
- `GET /api/jobs/approved` - Get approved jobs (students)
- `GET /api/jobs/pending` - Get pending jobs (welfare)
- `GET /api/jobs/department/:department` - Get department jobs
- `POST /api/jobs` - Create new job (department heads)
- `PATCH /api/jobs/:id/status` - Update job status (welfare)

### Applications
- `GET /api/applications/pending` - Get pending applications (welfare)
- `GET /api/applications/job/:jobId` - Get applications by job
- `GET /api/applications/my-applications` - Get my applications
- `POST /api/applications` - Apply for job (students)
- `PATCH /api/applications/:id/status` - Update application status

### Profiles
- `GET /api/profiles/email/:email` - Get profile by email
- `GET /api/profiles/me` - Get my profile
- `PUT /api/profiles` - Update profile

## Connecting React Native App

Update the `API_BASE_URL` in `lib/api.js`:

- **Android Emulator**: `http://10.0.2.2:3000/api`
- **iOS Simulator**: `http://localhost:3000/api`
- **Physical Device**: `http://YOUR_COMPUTER_IP:3000/api`

To find your computer's IP:
- Windows: Run `ipconfig` in Command Prompt
- Mac/Linux: Run `ifconfig` in Terminal

## Troubleshooting

### "MySQL connection failed"
- Make sure MySQL server is running
- Check your password in `.env` file
- Make sure the database `scholarconnect` exists

### "Access denied"
- Verify your MySQL username and password
- Check that the user has permissions on the database

### "ECONNREFUSED"
- Make sure the backend server is running
- Check the API_BASE_URL matches your server address

