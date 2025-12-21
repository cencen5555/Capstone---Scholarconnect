// lib/api.js - API service for MySQL backend
import AsyncStorage from '@react-native-async-storage/async-storage';

// Change this to your backend server URL
// For local development with Android emulator use: http://10.0.2.2:3000
// For local development with iOS simulator use: http://localhost:3000
// For physical device use your computer's local IP: http://192.168.x.x:3000
const API_BASE_URL = 'http://localhost:3000/api';

// Token storage key
const TOKEN_KEY = 'auth_token';
const USER_KEY = 'user_data';

// Helper function to get auth headers
const getAuthHeaders = async () => {
    const token = await AsyncStorage.getItem(TOKEN_KEY);
    return {
        'Content-Type': 'application/json',
        ...(token ? { 'Authorization': `Bearer ${token}` } : {})
    };
};

// Helper function for API calls
const apiCall = async (endpoint, options = {}) => {
    const headers = await getAuthHeaders();
    const url = `${API_BASE_URL}${endpoint}`;
    
    console.log(`API Call: ${options.method || 'GET'} ${url}`);
    
    try {
        const response = await fetch(url, {
            ...options,
            headers: {
                ...headers,
                ...options.headers
            }
        });

        const data = await response.json();
        console.log(`API Response (${response.status}):`, data);

        if (!response.ok) {
            throw new Error(data.message || 'API request failed');
        }

        return data;
    } catch (error) {
        console.error(`API Error for ${url}:`, error);
        throw error;
    }
};

// =====================================================
// AUTH SERVICES
// =====================================================

export const authService = {
    // Register new user
    async register(userData) {
        const response = await apiCall('/auth/register', {
            method: 'POST',
            body: JSON.stringify(userData)
        });
        return response;
    },

    // Login user
    async login(email, password) {
        const response = await apiCall('/auth/login', {
            method: 'POST',
            body: JSON.stringify({ email, password })
        });

        if (response.success && response.token) {
            // Store token and user data
            await AsyncStorage.setItem(TOKEN_KEY, response.token);
            await AsyncStorage.setItem(USER_KEY, JSON.stringify(response.user));
        }

        return response;
    },

    // Get current user
    async getCurrentUser() {
        try {
            const response = await apiCall('/auth/me');
            return response.user;
        } catch (error) {
            // If token is invalid, clear storage
            await this.logout();
            throw error;
        }
    },

    // Logout
    async logout() {
        await AsyncStorage.removeItem(TOKEN_KEY);
        await AsyncStorage.removeItem(USER_KEY);
    },

    // Check if user is logged in
    async isLoggedIn() {
        const token = await AsyncStorage.getItem(TOKEN_KEY);
        return !!token;
    },

    // Get stored user data
    async getStoredUser() {
        const userData = await AsyncStorage.getItem(USER_KEY);
        return userData ? JSON.parse(userData) : null;
    },

    // Get stored token
    async getToken() {
        return await AsyncStorage.getItem(TOKEN_KEY);
    }
};

// =====================================================
// USER SERVICES
// =====================================================

export const userService = {
    // Get user by email
    async getUserByEmail(email) {
        const response = await apiCall(`/users/email/${encodeURIComponent(email)}`);
        return response.user;
    },

    // Update user
    async updateUser(userId, userData) {
        const response = await apiCall(`/users/${userId}`, {
            method: 'PUT',
            body: JSON.stringify(userData)
        });
        return response;
    },

    // Get all students (for student welfare)
    async getAllStudents() {
        const response = await apiCall('/users/students');
        return { documents: response.students || [] };
    },

    // Get department statistics (for student welfare)
    async getDepartmentStats() {
        const response = await apiCall('/users/department-stats');
        return response.departmentStats || [];
    }
};

// =====================================================
// JOB SERVICES
// =====================================================

export const jobService = {
    // Get approved jobs (for students)
    async getApprovedJobs() {
        const response = await apiCall('/jobs/approved');
        return { documents: response.jobs || [] };
    },

    // Get pending jobs (for welfare)
    async getPendingJobs() {
        const response = await apiCall('/jobs/pending');
        return { documents: response.jobs || [] };
    },

    // Get department jobs
    async getDepartmentJobs(department) {
        const response = await apiCall(`/jobs/department/${encodeURIComponent(department)}`);
        return { documents: response.jobs || [] };
    },

    // Get my jobs (created by current user)
    async getMyJobs() {
        const response = await apiCall('/jobs/my-jobs');
        return { documents: response.jobs || [] };
    },

    // Create job
    async createJob(jobData) {
        const response = await apiCall('/jobs', {
            method: 'POST',
            body: JSON.stringify(jobData)
        });
        return response;
    },

    // Update job status
    async updateJobStatus(jobId, status) {
        const response = await apiCall(`/jobs/${jobId}/status`, {
            method: 'PATCH',
            body: JSON.stringify({ status })
        });
        return response;
    },

    // Get single job
    async getJob(jobId) {
        const response = await apiCall(`/jobs/${jobId}`);
        return response.job;
    }
};

// =====================================================
// APPLICATION SERVICES
// =====================================================

export const applicationService = {
    // Get pending applications
    async getPendingApplications() {
        const response = await apiCall('/applications/pending');
        return { documents: response.applications || [] };
    },

    // Get applications by job
    async getApplicationsByJob(jobId) {
        const response = await apiCall(`/applications/job/${jobId}`);
        return { documents: response.applications || [] };
    },

    // Get my applications
    async getMyApplications() {
        const response = await apiCall('/applications/my-applications');
        return { documents: response.applications || [] };
    },

    // Create application (apply for job)
    async createApplication(applicationData) {
        const response = await apiCall('/applications', {
            method: 'POST',
            body: JSON.stringify(applicationData)
        });
        return response;
    },

    // Update application status
    async updateApplicationStatus(applicationId, status) {
        const response = await apiCall(`/applications/${applicationId}/status`, {
            method: 'PATCH',
            body: JSON.stringify({ status })
        });
        return response;
    }
};

// =====================================================
// PROFILE SERVICES
// =====================================================

export const profileService = {
    // Get student profile by email
    async getStudentProfile(email) {
        try {
            const response = await apiCall(`/profiles/email/${encodeURIComponent(email)}`);
            return response.profile;
        } catch (error) {
            // Return null if profile not found
            if (error.message.includes('not found')) {
                return null;
            }
            throw error;
        }
    },

    // Get current user's profile
    async getMyProfile() {
        const response = await apiCall('/profiles/me');
        return response.profile;
    },

    // Update profile
    async updateStudentProfile(profileData) {
        const response = await apiCall('/profiles', {
            method: 'PUT',
            body: JSON.stringify(profileData)
        });
        return response;
    }
};

// =====================================================
// ENDORSEMENT SERVICES
// =====================================================

export const endorsementService = {
    // Create endorsement letter
    async createEndorsementLetter(endorsementData) {
        console.log('endorsementService.createEndorsementLetter called with:', endorsementData);
        const response = await apiCall('/endorsements', {
            method: 'POST',
            body: JSON.stringify(endorsementData)
        });
        console.log('endorsementService.createEndorsementLetter response:', response);
        return response;
    },

    // Get endorsement letter by application ID
    async getEndorsementByApplication(applicationId) {
        const response = await apiCall(`/endorsements/application/${applicationId}`);
        return response;
    },

    // Get all endorsement letters for supervisor
    async getMyEndorsements() {
        const response = await apiCall('/endorsements/my-endorsements');
        return { letters: response.letters || [] };
    }
};

// =====================================================
// CONTRACT SERVICES
// =====================================================

export const contractService = {
    // Get contracts pending DSF approval
    async getContractsPendingDSF() {
        const response = await apiCall('/contracts/pending-dsf');
        return { contracts: response.contracts || [] };
    },

    // Get DSF approved contracts
    async getDSFApprovedContracts() {
        const response = await apiCall('/contracts/approved');
        return { contracts: response.contracts || [] };
    },

    // Get my contracts (for work supervisors)
    async getMyContracts() {
        const response = await apiCall('/contracts/my-contracts');
        return { contracts: response.contracts || [] };
    },

    // Get contract by application ID (for students to view their approved contract)
    async getContractByApplication(applicationId) {
        const response = await apiCall(`/contracts/application/${applicationId}`);
        return response;
    },

    // Create contract
    async createContract(contractData) {
        const response = await apiCall('/contracts', {
            method: 'POST',
            body: JSON.stringify(contractData)
        });
        return response;
    },

    // DSF approve/reject contract
    async dsfApproveContract(contractId, decisionData) {
        const response = await apiCall(`/contracts/${contractId}/dsf-approve`, {
            method: 'PATCH',
            body: JSON.stringify(decisionData)
        });
        return response;
    }
};

// =====================================================
// CHATBOT SERVICES
// =====================================================

export const chatbotService = {
    // Send message to AI chatbot
    async sendMessage(message, conversationHistory = []) {
        const response = await apiCall('/chatbot/message', {
            method: 'POST',
            body: JSON.stringify({ message, conversationHistory })
        });
        return response;
    },

    // Check chatbot health status
    async checkHealth() {
        const response = await apiCall('/chatbot/health');
        return response;
    }
};

// =====================================================
// DATABASE SERVICE (Compatible interface with old code)
// =====================================================

export const databaseService = {
    // Job Operations
    async createJob(jobData) {
        return await jobService.createJob(jobData);
    },

    async getPendingJobs() {
        return await jobService.getPendingJobs();
    },

    async getApprovedJobs() {
        return await jobService.getApprovedJobs();
    },

    async getDepartmentJobs(department) {
        return await jobService.getDepartmentJobs(department);
    },

    async updateJobStatus(jobId, status) {
        return await jobService.updateJobStatus(jobId, status);
    },

    // Get my jobs (for work supervisors)
    async getMyJobs() {
        const response = await apiCall('/jobs/my-jobs');
        return { jobs: response.jobs || [] };
    },

    // Finance Office: Get jobs pending finance approval
    async getJobsPendingFinance() {
        const response = await apiCall('/jobs/pending-finance');
        return { jobs: response.jobs || [] };
    },

    // Finance Office: Get finance approved jobs
    async getFinanceApprovedJobs() {
        const response = await apiCall('/jobs/finance-approved');
        return { jobs: response.jobs || [] };
    },

    // Finance Office: Approve/reject job
    async financeApproveJob(jobId, decisionData) {
        console.log(`Finance approving job: ${jobId}`, decisionData);
        if (!jobId) {
            throw new Error('Job ID is required');
        }
        const response = await apiCall(`/jobs/${jobId}/finance-approve`, {
            method: 'PATCH',
            body: JSON.stringify(decisionData)
        });
        console.log('Finance approve response:', response);
        return response;
    },

    // Finance Office: Get pending hours requests
    async getPendingHoursRequests() {
        const response = await apiCall('/hours-requests/pending');
        return { requests: response.requests || [] };
    },

    // Finance Office: Approve hours request
    async approveHoursRequest(requestId, status) {
        const response = await apiCall(`/hours-requests/${requestId}/approve`, {
            method: 'PATCH',
            body: JSON.stringify({ status })
        });
        return response;
    },

    // Work Supervisor: Request additional hours
    async requestAdditionalHours(requestData) {
        const response = await apiCall('/hours-requests', {
            method: 'POST',
            body: JSON.stringify(requestData)
        });
        return response;
    },

    // Work Supervisor: Get endorsed applications
    async getEndorsedApplications() {
        const response = await apiCall('/applications/endorsed');
        return { applications: response.applications || [] };
    },

    // Student Welfare: Endorse application to Work Supervisor
    async endorseApplication(applicationId, data) {
        const response = await apiCall(`/applications/${applicationId}/interview`, {
            method: 'PATCH',
            body: JSON.stringify(data)
        });
        return response;
    },

    // Contract Operations
    async getContractsPendingDSF() {
        return await contractService.getContractsPendingDSF();
    },

    async getDSFApprovedContracts() {
        return await contractService.getDSFApprovedContracts();
    },

    async getMyContracts() {
        return await contractService.getMyContracts();
    },

    async createContract(contractData) {
        return await contractService.createContract(contractData);
    },

    async dsfApproveContract(contractId, decisionData) {
        return await contractService.dsfApproveContract(contractId, decisionData);
    },

    // Endorsement Operations
    async createEndorsementLetter(endorsementData) {
        return await endorsementService.createEndorsementLetter(endorsementData);
    },

    async getEndorsementByApplication(applicationId) {
        return await endorsementService.getEndorsementByApplication(applicationId);
    },

    async getMyEndorsements() {
        return await endorsementService.getMyEndorsements();
    },

    // Application Operations
    async createApplication(applicationData) {
        return await applicationService.createApplication({
            jobId: applicationData.jobId,
            coverLetter: applicationData.coverLetter,
            skills: applicationData.studentSkills,
            experience: applicationData.studentExperience
        });
    },

    async getPendingApplications() {
        return await applicationService.getPendingApplications();
    },

    async getApplicationsByJob(jobId) {
        return await applicationService.getApplicationsByJob(jobId);
    },

    async updateApplicationStatus(applicationId, status) {
        return await applicationService.updateApplicationStatus(applicationId, status);
    },

    // User/Profile Operations
    async getUserByEmail(email) {
        try {
            return await userService.getUserByEmail(email);
        } catch (error) {
            return null;
        }
    },

    async createUser(userData) {
        // Users are created through auth/register
        return userData;
    },

    async getStudentProfile(email) {
        return await profileService.getStudentProfile(email);
    },

    async createStudentProfile(profileData) {
        return await profileService.updateStudentProfile(profileData);
    },

    async updateStudentProfile(profileData) {
        return await profileService.updateStudentProfile(profileData);
    },

    // Test connection
    async testDatabaseConnection() {
        try {
            await apiCall('/health');
            return true;
        } catch (error) {
            return false;
        }
    }
};

export default {
    authService,
    userService,
    jobService,
    applicationService,
    profileService,
    contractService,
    endorsementService,
    chatbotService,
    databaseService
};

