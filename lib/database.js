// lib/database.js - MOCK VERSION
// This will work immediately without needing Appwrite setup

// Mock data storage (in-memory)
let mockUsers = [
  {
    $id: 'user-student-1',
    email: 'student@aup.edu.ph',
    role: 'student',
    fullName: 'John Student',
    studentId: '2024-00001',
    major: 'College of Science, Engineering, and Technology',
    yearOfStudy: '3',
    gpa: '3.5',
    phoneNumber: '09123456789',
    createdAt: '2024-01-01T00:00:00Z'
  },
  {
    $id: 'user-supervisor-1',
    email: 'supervisor@aup.edu.ph',
    role: 'work_supervisor',
    fullName: 'Dr. Work Supervisor',
    department: 'Computer Science',
    createdAt: '2024-01-01T00:00:00Z'
  },
  {
    $id: 'user-welfare-1',
    email: 'welfare@aup.edu.ph',
    role: 'student_welfare',
    fullName: 'Student Welfare Officer',
    department: 'Student Welfare Office',
    createdAt: '2024-01-01T00:00:00Z'
  },
  {
    $id: 'user-finance-1',
    email: 'finance@aup.edu.ph',
    role: 'finance_office',
    fullName: 'Finance Office',
    department: 'Finance Department',
    createdAt: '2024-01-01T00:00:00Z'
  },
  {
    $id: 'user-dsf-1',
    email: 'dsf@aup.edu.ph',
    role: 'dsf',
    fullName: 'Director of Student Finance',
    department: 'Student Finance Office',
    createdAt: '2024-01-01T00:00:00Z'
  }
];

let mockStudentProfiles = [
  {
    $id: 'profile-1',
    userId: 'user-student-1',
    email: 'student@aup.edu.ph',
    name: 'John Student',
    phone: '09123456789',
    studentId: '2024-00001',
    major: 'Computer Science',
    graduationYear: '2026',
    gpa: '3.5',
    bio: 'A passionate student interested in web development and AI.',
    skills: ['JavaScript', 'React', 'Python'],
    experience: [],
    education: [],
    projects: [],
    resumeUrl: '',
    linkedin: '',
    github: '',
    portfolio: '',
    profileImage: null,
    updatedAt: '2024-01-15T00:00:00Z'
  }
];

let mockJobs = [
  {
    $id: 'job-1',
    title: 'Web Developer Intern',
    type: 'Internship',
    description: 'Develop web applications using React and Node.js',
    department: 'Computer Science',
    requirements: 'JavaScript, React, HTML, CSS',
    deadline: '2024-12-31',
    status: 'approved',
    submittedBy: 'Dr. Smith',
    createdBy: 'user-123',
    applicants: 3,
    createdAt: '2024-01-15T10:30:00Z'
  },
  {
    $id: 'job-2',
    title: 'Research Assistant',
    type: 'Part-time',
    description: 'Assist in academic research projects',
    department: 'Computer Science',
    requirements: 'Research skills, Python, Data Analysis',
    deadline: '2024-11-30',
    status: 'pending',
    submittedBy: 'Prof. Johnson',
    createdBy: 'user-456',
    applicants: 0,
    createdAt: '2024-01-20T14:45:00Z'
  }
];

let mockApplications = [
  {
    $id: 'app-1',
    jobId: 'job-1',
    jobTitle: 'Web Developer Intern',
    studentName: 'John Doe',
    studentEmail: 'john@email.com',
    studentSkills: 'React, Node.js, JavaScript',
    studentExperience: '2 years web development',
    status: 'pending',
    appliedDate: '2024-01-18T09:15:00Z'
  }
];

export const databaseService = {
    // Job Operations
    async createJob(jobData) {
        console.log("🔴 MOCK: Creating job", jobData);
        
        // Simulate API delay
        await new Promise(resolve => setTimeout(resolve, 1000));
        
        // Create new job
        const newJob = {
            $id: 'job-' + (mockJobs.length + 1),
            ...jobData,
            status: 'pending',
            applicants: 0,
            createdAt: new Date().toISOString()
        };
        
        mockJobs.push(newJob);
        console.log("🟢 MOCK: Job created successfully", newJob);
        
        return newJob;
    },

    async getPendingJobs() {
        console.log("MOCK: Getting pending jobs");
        await new Promise(resolve => setTimeout(resolve, 500));
        
        return {
            documents: mockJobs.filter(job => job.status === 'pending')
        };
    },

    async getApprovedJobs() {
        console.log("MOCK: Getting approved jobs");
        await new Promise(resolve => setTimeout(resolve, 500));
        
        return {
            documents: mockJobs.filter(job => job.status === 'approved')
        };
    },

    async getDepartmentJobs(department) {
        console.log("MOCK: Getting department jobs for", department);
        await new Promise(resolve => setTimeout(resolve, 500));
        
        return {
            documents: mockJobs.filter(job => job.department === department)
        };
    },

    async updateJobStatus(jobId, status) {
        console.log("MOCK: Updating job", jobId, "to", status);
        await new Promise(resolve => setTimeout(resolve, 500));
        
        const job = mockJobs.find(j => j.$id === jobId);
        if (job) {
            job.status = status;
        }
        
        return job;
    },

    // Application Operations
    async createApplication(applicationData) {
        console.log("MOCK: Creating application", applicationData);
        await new Promise(resolve => setTimeout(resolve, 1000));
        
        const newApp = {
            $id: 'app-' + (mockApplications.length + 1),
            ...applicationData,
            status: 'pending',
            appliedDate: new Date().toISOString()
        };
        
        mockApplications.push(newApp);
        
        // Update applicant count for the job
        const job = mockJobs.find(j => j.$id === applicationData.jobId);
        if (job) {
            job.applicants = (job.applicants || 0) + 1;
        }
        
        return newApp;
    },

    async getPendingApplications() {
        console.log("MOCK: Getting pending applications");
        await new Promise(resolve => setTimeout(resolve, 500));
        
        return {
            documents: mockApplications.filter(app => app.status === 'pending')
        };
    },

    async getApplicationsByJob(jobId) {
        console.log("MOCK: Getting applications for job", jobId);
        await new Promise(resolve => setTimeout(resolve, 500));
        
        return {
            documents: mockApplications.filter(app => app.jobId === jobId)
        };
    },

    async updateApplicationStatus(applicationId, status) {
        console.log("MOCK: Updating application", applicationId, "to", status);
        await new Promise(resolve => setTimeout(resolve, 500));
        
        const app = mockApplications.find(a => a.$id === applicationId);
        if (app) {
            app.status = status;
        }
        
        return app;
    },

    // Test function
    async testDatabaseConnection() {
        console.log("MOCK: Testing database connection");
        await new Promise(resolve => setTimeout(resolve, 500));
        return true;
    },

    // Debug function to see current data
    getMockData() {
        return {
            jobs: mockJobs,
            applications: mockApplications
        };
    },

    // User/Profile Operations
    async getUserByEmail(email) {
        console.log("MOCK: Getting user by email", email);
        await new Promise(resolve => setTimeout(resolve, 300));
        
        const user = mockUsers.find(u => u.email === email);
        return user || null;
    },

    async createUser(userData) {
        console.log("MOCK: Creating user", userData);
        await new Promise(resolve => setTimeout(resolve, 500));
        
        const newUser = {
            $id: 'user-' + Date.now(),
            ...userData,
            createdAt: new Date().toISOString()
        };
        
        mockUsers.push(newUser);
        console.log("MOCK: User created", newUser);
        return newUser;
    },

    async updateUserRole(email, role) {
        console.log("MOCK: Updating user role", email, role);
        await new Promise(resolve => setTimeout(resolve, 300));
        
        const user = mockUsers.find(u => u.email === email);
        if (user) {
            user.role = role;
        }
        return user;
    },

    // Student Profile Operations
    async getStudentProfile(email) {
        console.log("MOCK: Getting student profile for", email);
        await new Promise(resolve => setTimeout(resolve, 300));
        
        const profile = mockStudentProfiles.find(p => p.email === email);
        return profile || null;
    },

    async createStudentProfile(profileData) {
        console.log("MOCK: Creating student profile", profileData);
        await new Promise(resolve => setTimeout(resolve, 500));
        
        const existingProfile = mockStudentProfiles.find(p => p.email === profileData.email);
        
        if (existingProfile) {
            // Update existing profile
            Object.assign(existingProfile, profileData, { updatedAt: new Date().toISOString() });
            return existingProfile;
        }
        
        const newProfile = {
            $id: 'profile-' + Date.now(),
            ...profileData,
            skills: profileData.skills || [],
            experience: profileData.experience || [],
            education: profileData.education || [],
            projects: profileData.projects || [],
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };
        
        mockStudentProfiles.push(newProfile);
        console.log("MOCK: Student profile created", newProfile);
        return newProfile;
    },

    async updateStudentProfile(profileData) {
        console.log("MOCK: Updating student profile", profileData);
        await new Promise(resolve => setTimeout(resolve, 500));
        
        const existingProfile = mockStudentProfiles.find(p => p.email === profileData.email);
        
        if (existingProfile) {
            Object.assign(existingProfile, profileData, { updatedAt: new Date().toISOString() });
            console.log("MOCK: Profile updated", existingProfile);
            return existingProfile;
        }
        
        // If no profile exists, create one
        return await this.createStudentProfile(profileData);
    },

    // Reset function for testing
    resetMockData() {
        mockUsers = [
          {
            $id: 'user-student-1',
            email: 'student@aup.edu.ph',
            role: 'student',
            fullName: 'John Student',
            studentId: '2024-00001',
            major: 'College of Science, Engineering, and Technology',
            yearOfStudy: '3',
            gpa: '3.5',
            phoneNumber: '09123456789',
            createdAt: '2024-01-01T00:00:00Z'
          },
          {
            $id: 'user-supervisor-1',
            email: 'supervisor@aup.edu.ph',
            role: 'work_supervisor',
            fullName: 'Dr. Work Supervisor',
            department: 'Computer Science',
            createdAt: '2024-01-01T00:00:00Z'
          },
          {
            $id: 'user-welfare-1',
            email: 'welfare@aup.edu.ph',
            role: 'student_welfare',
            fullName: 'Student Welfare Officer',
            department: 'Student Welfare Office',
            createdAt: '2024-01-01T00:00:00Z'
          },
          {
            $id: 'user-finance-1',
            email: 'finance@aup.edu.ph',
            role: 'finance_office',
            fullName: 'Finance Office',
            department: 'Finance Department',
            createdAt: '2024-01-01T00:00:00Z'
          },
          {
            $id: 'user-dsf-1',
            email: 'dsf@aup.edu.ph',
            role: 'dsf',
            fullName: 'Director of Student Finance',
            department: 'Student Finance Office',
            createdAt: '2024-01-01T00:00:00Z'
          }
        ];

        mockStudentProfiles = [
          {
            $id: 'profile-1',
            userId: 'user-student-1',
            email: 'student@aup.edu.ph',
            name: 'John Student',
            phone: '09123456789',
            studentId: '2024-00001',
            major: 'Computer Science',
            graduationYear: '2026',
            gpa: '3.5',
            bio: 'A passionate student interested in web development and AI.',
            skills: ['JavaScript', 'React', 'Python'],
            experience: [],
            education: [],
            projects: [],
            resumeUrl: '',
            linkedin: '',
            github: '',
            portfolio: '',
            profileImage: null,
            updatedAt: '2024-01-15T00:00:00Z'
          }
        ];

        mockJobs = [
          {
            $id: 'job-1',
            title: 'Web Developer Intern',
            type: 'Internship',
            description: 'Develop web applications using React and Node.js',
            department: 'Computer Science',
            requirements: 'JavaScript, React, HTML, CSS',
            deadline: '2024-12-31',
            status: 'approved',
            submittedBy: 'Dr. Smith',
            createdBy: 'user-123',
            applicants: 3,
            createdAt: '2024-01-15T10:30:00Z'
          },
          {
            $id: 'job-2',
            title: 'Research Assistant',
            type: 'Part-time',
            description: 'Assist in academic research projects',
            department: 'Computer Science',
            requirements: 'Research skills, Python, Data Analysis',
            deadline: '2024-11-30',
            status: 'pending',
            submittedBy: 'Prof. Johnson',
            createdBy: 'user-456',
            applicants: 0,
            createdAt: '2024-01-20T14:45:00Z'
          }
        ];
        
        mockApplications = [
          {
            $id: 'app-1',
            jobId: 'job-1',
            jobTitle: 'Web Developer Intern',
            studentName: 'John Doe',
            studentEmail: 'john@email.com',
            studentSkills: 'React, Node.js, JavaScript',
            studentExperience: '2 years web development',
            status: 'pending',
            appliedDate: '2024-01-18T09:15:00Z'
          }
        ];
    }
};