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

// Helper function to upload file
const uploadFile = async (file, documentType) => {
    const formData = new FormData();
    formData.append('document', file);
    formData.append('documentType', documentType);
    
    const token = await AsyncStorage.getItem(TOKEN_KEY);
    
    const response = await fetch(`${API_BASE_URL}/uploads/scholarship-document`, {
        method: 'POST',
        headers: {
            ...(token ? { 'Authorization': `Bearer ${token}` } : {})
        },
        body: formData
    });
    
    const data = await response.json();
    if (!response.ok) {
        throw new Error(data.message || 'File upload failed');
    }
    return data;
};

// Helper to convert relative file path to full URL (for persisted uploads)
const getFullFileUrl = (path) => {
    if (!path) return null;
    if (path.startsWith('http://') || path.startsWith('https://') || path.startsWith('blob:') || path.startsWith('data:')) return path;
    const base = API_BASE_URL.replace(/\/api\/?$/, '');
    return path.startsWith('/') ? base + path : `${base}/api/uploads/view/${path}`;
};

// Export for direct use
export { uploadFile, API_BASE_URL, getFullFileUrl };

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
    },

    // Request password reset
    async requestPasswordReset(email) {
        const response = await apiCall('/password-reset/request', {
            method: 'POST',
            body: JSON.stringify({ email })
        });
        return response;
    },

    // Verify reset token
    async verifyResetToken(token) {
        const response = await apiCall(`/password-reset/verify/${token}`);
        return response;
    },

    // Reset password with token
    async resetPassword(token, newPassword, confirmPassword) {
        const response = await apiCall('/password-reset/reset', {
            method: 'POST',
            body: JSON.stringify({ token, newPassword, confirmPassword })
        });
        return response;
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
    },

    // Get current user profile
    async getProfile() {
        const response = await apiCall('/users/profile');
        return response.profile;
    },

    // Update current user profile
    async updateProfile(profileData) {
        const response = await apiCall('/users/profile', {
            method: 'PUT',
            body: JSON.stringify(profileData)
        });
        return response;
    },

    // Change password
    async changePassword(currentPassword, newPassword) {
        const response = await apiCall('/users/change-password', {
            method: 'POST',
            body: JSON.stringify({ currentPassword, newPassword })
        });
        return response;
    },

    // Get rate per hour (Finance setting for semester)
    async getRatePerHour() {
        try {
            const response = await apiCall('/users/rate-per-hour');
            return response;
        } catch (error) {
            console.log("Rate per hour not set:", error);
            return { rate: 0 };
        }
    },

    // Update rate per hour (Finance sets this for semester)
    async updateRatePerHour(rate) {
        const response = await apiCall('/users/rate-per-hour', {
            method: 'POST',
            body: JSON.stringify({ rate })
        });
        return response;
    },

    // Get department required hours (for Finance Report)
    async getDepartmentRequiredHours(department) {
        try {
            const response = await apiCall(`/settings/department-hours/${encodeURIComponent(department)}`);
            return response;
        } catch (error) {
            console.log("Could not fetch department required hours:", error);
            return { required_hours: 0 };
        }
    },

    // Get work requirements settings
    async getWorkRequirements() {
        try {
            const response = await apiCall('/settings/work-requirements');
            return response;
        } catch (error) {
            console.log("Work requirements not set:", error);
            return null;
        }
    },

    // Update work requirements
    async updateWorkRequirements(data) {
        const response = await apiCall('/settings/work-requirements', {
            method: 'POST',
            body: JSON.stringify(data)
        });
        return response;
    },

    // Get department students with hours (for Finance Report)
    async getDepartmentStudentsWithHours(department, month, year) {
        const response = await apiCall(
            `/reports/department-students?department=${encodeURIComponent(department)}&month=${month}&year=${year}`
        );
        return response.students || [];
    },

    // Global search
    async search(query, type = null) {
        const params = new URLSearchParams({ query });
        if (type) params.append('type', type);
        const response = await apiCall(`/users/search?${params.toString()}`);
        return response;
    },

    // Get work requirements (Finance)
    async getWorkRequirements() {
        const response = await apiCall('/users/work-requirements');
        return response.requirements;
    },

    // Update work requirements (Finance)
    async updateWorkRequirements(requirements) {
        const response = await apiCall('/users/work-requirements', {
            method: 'PUT',
            body: JSON.stringify(requirements)
        });
        return response;
    },

    // Get work statistics (Finance/DSF)
    async getWorkStatistics(month = null, year = null) {
        const params = new URLSearchParams();
        if (month) params.append('month', month);
        if (year) params.append('year', year);
        const url = `/users/work-statistics${params.toString() ? `?${params.toString()}` : ''}`;
        const response = await apiCall(url);
        return response.statistics;
    },

    // Get department students with hours (Finance)
    async getDepartmentStudentsWithHours(department, month = null, year = null) {
        const params = new URLSearchParams();
        if (department) params.append('department', department);
        if (month) params.append('month', month);
        if (year) params.append('year', year);
        const url = `/users/department-students-hours${params.toString() ? `?${params.toString()}` : ''}`;
        const response = await apiCall(url);
        return response.students || [];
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

    // Get all applications (for reports)
    async getAllApplications() {
        const response = await apiCall('/applications/all');
        return { applications: response.applications || [] };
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
    },

    // Check if student has active job (one job at a time validation)
    async getMyActiveJob() {
        const response = await apiCall('/applications/my-active-job');
        return response;
    },

    // Check if student can apply for jobs
    async canApply() {
        const response = await apiCall('/applications/can-apply');
        return response;
    },

    // Cancel/withdraw application (Student)
    async cancelApplication(applicationId) {
        const response = await apiCall(`/applications/${applicationId}/cancel`, {
            method: 'PATCH'
        });
        return response;
    },

    // Delete application (Work Supervisor - only rejected/cancelled)
    async deleteApplication(applicationId) {
        const response = await apiCall(`/applications/${applicationId}`, {
            method: 'DELETE'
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

    // Get full student profile by user ID (for supervisors viewing applications)
    async getStudentProfileByUserId(userId) {
        try {
            const response = await apiCall(`/profiles/user/${userId}`);
            return response;
        } catch (error) {
            console.error('Error fetching student profile:', error);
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
    },

    // Get my active contracts (for students - multiple work placements)
    async getMyActiveContracts() {
        try {
            const response = await apiCall('/contracts/my-active');
            return { contracts: response.contracts || [] };
        } catch (error) {
            console.log("Could not fetch active contracts:", error);
            return { contracts: [] };
        }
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

    // Finance Office: Get chart statistics (pendingCount, approvedCount, rejectedCount, departmentNames, departmentCounts)
    async getFinanceChartStats() {
        return await apiCall('/jobs/finance-chart-stats');
    },

    // Finance Office: Get job vacancies summary
    async getJobVacanciesSummary() {
        const response = await apiCall('/jobs/vacancies/summary');
        return response;
    },

    // Get approved students count (for Finance dashboard)
    async getApprovedStudentsCount() {
        const response = await apiCall('/users/approved-students-count');
        return response.count || 0;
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

    async getAllApplications() {
        return await applicationService.getAllApplications();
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

// =====================================================
// INTERVIEW SERVICES
// =====================================================

export const interviewService = {
    // Get available interview slots
    async getAvailableSlots(upcoming = true) {
        const response = await apiCall(`/interviews/slots?upcoming=${upcoming}`);
        return response.slots || [];
    },

    // Create interview slot (Student Welfare)
    async createSlot(slotData) {
        return await apiCall('/interviews/slots', {
            method: 'POST',
            body: JSON.stringify(slotData)
        });
    },

    // Create multiple slots (Student Welfare)
    async createBulkSlots(slots) {
        return await apiCall('/interviews/slots/bulk', {
            method: 'POST',
            body: JSON.stringify({ slots })
        });
    },

    // Update slot (Student Welfare)
    async updateSlot(slotId, data) {
        return await apiCall(`/interviews/slots/${slotId}`, {
            method: 'PATCH',
            body: JSON.stringify(data)
        });
    },

    // Delete slot (Student Welfare)
    async deleteSlot(slotId) {
        return await apiCall(`/interviews/slots/${slotId}`, {
            method: 'DELETE'
        });
    },

    // Get all appointments (Student Welfare)
    async getAllAppointments(filters = {}) {
        const params = new URLSearchParams(filters).toString();
        const response = await apiCall(`/interviews/appointments${params ? `?${params}` : ''}`);
        return response.appointments || [];
    },

    // Get my appointments (Student)
    async getMyAppointments() {
        const response = await apiCall('/interviews/my-appointments');
        return response.appointments || [];
    },

    // Book an interview slot (Student)
    async bookSlot(slotId, applicationId = null) {
        return await apiCall('/interviews/appointments', {
            method: 'POST',
            body: JSON.stringify({ slotId, applicationId })
        });
    },

    // Cancel appointment (Student or Student Welfare)
    async cancelAppointment(appointmentId, reason = null) {
        return await apiCall(`/interviews/appointments/${appointmentId}`, {
            method: 'DELETE',
            body: JSON.stringify({ reason })
        });
    },

    // Schedule interview (Student)
    async scheduleInterview(slotId, applicationId = null) {
        return await apiCall('/interviews/appointments', {
            method: 'POST',
            body: JSON.stringify({ slotId, applicationId })
        });
    },

    // Update appointment (Student Welfare)
    async updateAppointment(appointmentId, data) {
        return await apiCall(`/interviews/appointments/${appointmentId}`, {
            method: 'PATCH',
            body: JSON.stringify(data)
        });
    },

    // Cancel appointment
    async cancelAppointment(appointmentId, reason = null) {
        return await apiCall(`/interviews/appointments/${appointmentId}`, {
            method: 'DELETE',
            body: JSON.stringify({ reason })
        });
    }
};

// =====================================================
// DTR (DAILY TIME RECORD) SERVICES
// =====================================================

export const dtrService = {
    // Get students with contracts for DTR (Work Supervisor)
    async getStudentsForDTR() {
        const response = await apiCall('/dtr/students');
        return response.students || [];
    },

    // Get DTR records for supervisor
    async getSupervisorDTR(filters = {}) {
        const params = new URLSearchParams(filters).toString();
        const response = await apiCall(`/dtr/supervisor${params ? `?${params}` : ''}`);
        return response.records || [];
    },

    // Get DTR for specific contract
    async getContractDTR(contractId, month = null, year = null, startDate = null, endDate = null) {
        const params = new URLSearchParams();
        if (startDate && endDate) {
            params.append('startDate', startDate);
            params.append('endDate', endDate);
        } else if (month && year) {
            params.append('month', month);
            params.append('year', year);
        }
        const url = `/dtr/contract/${contractId}${params.toString() ? `?${params.toString()}` : ''}`;
        return await apiCall(url);
    },

    // Create/Update DTR record
    async saveDTRRecord(recordData) {
        return await apiCall('/dtr', {
            method: 'POST',
            body: JSON.stringify(recordData)
        });
    },

    // Bulk save DTR records
    async saveBulkDTR(contractId, records) {
        return await apiCall('/dtr/bulk', {
            method: 'POST',
            body: JSON.stringify({ contractId, records })
        });
    },

    // Delete DTR record
    async deleteDTRRecord(recordId) {
        return await apiCall(`/dtr/${recordId}`, {
            method: 'DELETE'
        });
    },

    // Update DTR record (edit time_in, time_out, break_out, break_in)
    async updateDtrRecord(recordId, data) {
        return await apiCall(`/dtr/${recordId}`, {
            method: 'PATCH',
            body: JSON.stringify(data)
        });
    },

    // Approve DTR record (Supervisor approves hours)
    async approveDtrRecord(recordId) {
        return await apiCall(`/dtr/${recordId}/approve`, {
            method: 'PATCH'
        });
    },

    // Get my DTR (Student)
    async getMyDTR(month = null, year = null) {
        let url = '/dtr/my-records';
        if (month && year) {
            url += `?month=${month}&year=${year}`;
        }
        const response = await apiCall(url);
        return response;
    },

    // Get all students DTR for DSF dashboard
    async getDSFStudentsDTR(month = null, year = null, search = null) {
        const params = new URLSearchParams();
        if (month) params.append('month', month);
        if (year) params.append('year', year);
        if (search) params.append('search', search);
        const url = `/dtr/dsf/all-students${params.toString() ? `?${params.toString()}` : ''}`;
        const response = await apiCall(url);
        return response;
    },

    // Get specific student DTR for DSF
    async getDSFStudentDetail(studentId, month = null, year = null) {
        const params = new URLSearchParams();
        if (month) params.append('month', month);
        if (year) params.append('year', year);
        const url = `/dtr/dsf/student/${studentId}${params.toString() ? `?${params.toString()}` : ''}`;
        const response = await apiCall(url);
        return response;
    },

    // =====================================================
    // RFID SCANNING METHODS
    // =====================================================

    // Get students with RFID cards for supervisor
    async getRfidStudents() {
        const response = await apiCall('/dtr/rfid/students');
        return response.students || [];
    },

    // Assign RFID card to student
    async assignRfidCard(studentId, rfidUid, notes = null) {
        return await apiCall('/dtr/rfid/assign', {
            method: 'POST',
            body: JSON.stringify({ studentId, rfidUid, notes })
        });
    },

    // Process RFID scan (Time In/Out/Break)
    async processRfidScan(rfidUid) {
        return await apiCall('/dtr/rfid/scan', {
            method: 'POST',
            body: JSON.stringify({ rfidUid })
        });
    },

    // Get today's RFID scan logs
    async getTodayScanLogs() {
        return await apiCall('/dtr/rfid/today-logs');
    },

    // Manual scan entry with specific type
    async manualRfidScan(rfidUid, scanType, time = null) {
        return await apiCall('/dtr/rfid/manual-scan', {
            method: 'POST',
            body: JSON.stringify({ rfidUid, scanType, time })
        });
    },

    // Deactivate RFID card
    async deactivateRfidCard(cardId, reason = null) {
        return await apiCall(`/dtr/rfid/${cardId}/deactivate`, {
            method: 'PATCH',
            body: JSON.stringify({ reason })
        });
    },

    // =====================================================
    // STUDENT DTR METHODS (Hours Worked Tab)
    // =====================================================

    // Student updates job_done for their own record
    async updateJobDone(recordId, jobDone) {
        return await apiCall(`/dtr/${recordId}/job-done`, {
            method: 'PATCH',
            body: JSON.stringify({ jobDone })
        });
    },

    // Get edit logs for transparency (Student)
    async getMyEditLogs(month = null, year = null, limit = 50) {
        const params = new URLSearchParams();
        if (month) params.append('month', month);
        if (year) params.append('year', year);
        if (limit) params.append('limit', limit);
        const url = `/dtr/my-edit-logs${params.toString() ? `?${params.toString()}` : ''}`;
        const response = await apiCall(url);
        return response.logs || [];
    },

    // Work Supervisor updates job_done
    async supervisorUpdateJobDone(recordId, jobDone) {
        return await apiCall(`/dtr/${recordId}/supervisor-job-done`, {
            method: 'PATCH',
            body: JSON.stringify({ jobDone })
        });
    },

    // Get edit logs for a contract (Work Supervisor)
    async getContractEditLogs(contractId, limit = 100) {
        const response = await apiCall(`/dtr/contract/${contractId}/edit-logs?limit=${limit}`);
        return response.logs || [];
    }
};

// =====================================================
// REGISTRATION APPROVAL SERVICES
// =====================================================

export const registrationService = {
    // Get pending registrations (Student Welfare)
    async getPendingRegistrations() {
        const response = await apiCall('/users/pending-registrations');
        return response.pendingUsers || [];
    },

    // Approve registration (Student Welfare)
    async approveRegistration(userId) {
        return await apiCall(`/users/${userId}/approve`, {
            method: 'PATCH'
        });
    },

    // Reject registration (Student Welfare)
    async rejectRegistration(userId, reason = null) {
        return await apiCall(`/users/${userId}/reject`, {
            method: 'DELETE',
            body: JSON.stringify({ reason })
        });
    },

    // Get registration stats (Student Welfare)
    async getRegistrationStats() {
        const response = await apiCall('/users/registration-stats');
        return response.stats || {};
    }
};

// =====================================================
// SCHOLARSHIP APPLICATION SERVICES
// =====================================================

export const scholarshipService = {
    // Submit new scholarship application
    async submitApplication(applicationData) {
        const response = await apiCall('/scholarship/apply', {
            method: 'POST',
            body: JSON.stringify(applicationData)
        });
        return response;
    },

    // Get all scholarship applications (Student Welfare)
    async getAllApplications(filters = {}) {
        const params = new URLSearchParams(filters).toString();
        const response = await apiCall(`/scholarship/all${params ? `?${params}` : ''}`);
        return response;
    },

    // Get pending scholarship applications (Student Welfare)
    async getPendingApplications() {
        const response = await apiCall('/scholarship/pending');
        return response;
    },

    // Get single application details
    async getApplication(applicationId) {
        const response = await apiCall(`/scholarship/${applicationId}`);
        return response;
    },

    // Update application status (Student Welfare)
    async updateApplicationStatus(applicationId, status, reviewNotes = null) {
        const response = await apiCall(`/scholarship/${applicationId}/status`, {
            method: 'PATCH',
            body: JSON.stringify({ status, reviewNotes })
        });
        return response;
    },

    // Schedule interview (Student Welfare)
    async scheduleInterview(applicationId, interviewDate, notes = null) {
        const response = await apiCall(`/scholarship/${applicationId}/schedule-interview`, {
            method: 'PATCH',
            body: JSON.stringify({ interviewDate, notes })
        });
        return response;
    },

    // Record interview result (Student Welfare)
    async recordInterviewResult(applicationId, interviewNotes, passed) {
        const response = await apiCall(`/scholarship/${applicationId}/interview-result`, {
            method: 'PATCH',
            body: JSON.stringify({ interviewNotes, passed })
        });
        return response;
    },

    // Get applications pending DSF approval (DSF)
    async getDsfPendingApplications() {
        const response = await apiCall('/scholarship/dsf/pending');
        return response;
    },

    // DSF approve/reject commitment (DSF only)
    async dsfApproveCommitment(applicationId, approved, notes = null) {
        const response = await apiCall(`/scholarship/${applicationId}/dsf-commitment`, {
            method: 'PATCH',
            body: JSON.stringify({ approved, notes })
        });
        return response;
    },

    // Get scholarship statistics
    async getStatistics() {
        const response = await apiCall('/scholarship/stats/overview');
        return response;
    },

    // Get my scholarship application (for students)
    async getMyApplication() {
        const response = await apiCall('/scholarship/my-application');
        return response;
    },

    // Update my scholarship application (for students)
    async updateMyApplication(applicationData) {
        const response = await apiCall('/scholarship/my-application', {
            method: 'PUT',
            body: JSON.stringify(applicationData)
        });
        return response;
    },

    // =====================================================
    // RETURNING STUDENT REQUIREMENTS WORKFLOW
    // =====================================================

    // Get returning application progress
    async getReturningProgress() {
        const response = await apiCall('/scholarship/returning/progress');
        return response;
    },

    // Step 1: Send DSF commitment request
    async sendDsfRequest() {
        const response = await apiCall('/scholarship/returning/send-dsf', {
            method: 'POST'
        });
        return response;
    },

    // Upload requirement document (grades, evaluation, convocation, psych_test)
    async uploadRequirement(requirementType, filePath) {
        const response = await apiCall('/scholarship/returning/upload-requirement', {
            method: 'POST',
            body: JSON.stringify({ requirementType, filePath })
        });
        return response;
    },

    // Step 5: Send SSO request for policy adherence
    async sendSsoRequest() {
        const response = await apiCall('/scholarship/returning/send-sso', {
            method: 'POST'
        });
        return response;
    }
};

// =====================================================
// CONTRACT REQUEST SERVICES
// =====================================================

export const contractRequestService = {
    // Get student's active contract
    async getMyActiveContract() {
        const response = await apiCall('/contract-requests/my-active-contract');
        return response;
    },

    // Get student's contract requests
    async getMyRequests() {
        const response = await apiCall('/contract-requests/my-requests');
        return response.requests || [];
    },

    // Submit renewal request
    async submitRenewalRequest(data) {
        return await apiCall('/contract-requests/renewal', {
            method: 'POST',
            body: JSON.stringify(data)
        });
    },

    // Submit transfer request
    async submitTransferRequest(data) {
        return await apiCall('/contract-requests/transfer', {
            method: 'POST',
            body: JSON.stringify(data)
        });
    },

    // Submit stop request
    async submitStopRequest(data) {
        return await apiCall('/contract-requests/stop', {
            method: 'POST',
            body: JSON.stringify(data)
        });
    },

    // Student Welfare: Get pending requests
    async getWelfarePendingRequests() {
        const response = await apiCall('/contract-requests/welfare/pending');
        return response.requests || [];
    },

    // Student Welfare: Get all requests
    async getWelfareAllRequests(filters = {}) {
        const params = new URLSearchParams(filters).toString();
        const response = await apiCall(`/contract-requests/welfare/all${params ? `?${params}` : ''}`);
        return response.requests || [];
    },

    // Student Welfare: Review request
    async welfareReviewRequest(requestId, action, welfareNotes = null) {
        return await apiCall(`/contract-requests/welfare/${requestId}/review`, {
            method: 'PATCH',
            body: JSON.stringify({ action, welfareNotes })
        });
    },

    // Work Supervisor: Get pending requests
    async getSupervisorPendingRequests() {
        const response = await apiCall('/contract-requests/supervisor/pending');
        return response.requests || [];
    },

    // Work Supervisor: Get all requests
    async getSupervisorAllRequests(filters = {}) {
        const params = new URLSearchParams(filters).toString();
        const response = await apiCall(`/contract-requests/supervisor/all${params ? `?${params}` : ''}`);
        return response.requests || [];
    },

    // Work Supervisor: Make decision
    async supervisorDecision(requestId, action, supervisorNotes = null) {
        return await apiCall(`/contract-requests/supervisor/${requestId}/decision`, {
            method: 'PATCH',
            body: JSON.stringify({ action, supervisorNotes })
        });
    },

    // Get single request by ID
    async getRequest(requestId) {
        const response = await apiCall(`/contract-requests/${requestId}`);
        return response.request;
    },

    // Get statistics
    async getStats() {
        const response = await apiCall('/contract-requests/stats/overview');
        return response.stats;
    }
};

// =====================================================
// ADMIN SERVICES
// =====================================================

export const adminService = {
    // Get all users
    async getUsers(filters = {}) {
        const params = new URLSearchParams(filters).toString();
        const response = await apiCall(`/admin/users${params ? `?${params}` : ''}`);
        return response;
    },

    // Get single user
    async getUser(userId) {
        const response = await apiCall(`/admin/users/${userId}`);
        return response;
    },

    // Create user
    async createUser(userData) {
        return await apiCall('/admin/users', {
            method: 'POST',
            body: JSON.stringify(userData)
        });
    },

    // Update user
    async updateUser(userId, userData) {
        return await apiCall(`/admin/users/${userId}`, {
            method: 'PUT',
            body: JSON.stringify(userData)
        });
    },

    // Deactivate user
    async deactivateUser(userId, reason = null) {
        return await apiCall(`/admin/users/${userId}/deactivate`, {
            method: 'PATCH',
            body: JSON.stringify({ reason })
        });
    },

    // Reactivate user
    async reactivateUser(userId) {
        return await apiCall(`/admin/users/${userId}/reactivate`, {
            method: 'PATCH'
        });
    },

    // Reset user password
    async resetUserPassword(userId, newPassword) {
        return await apiCall(`/admin/users/${userId}/reset-password`, {
            method: 'POST',
            body: JSON.stringify({ newPassword })
        });
    },

    // Get pending approvals
    async getPendingApprovals() {
        const response = await apiCall('/admin/pending-approvals');
        return response.pendingApprovals;
    },

    // Override approval
    async overrideApproval(type, id, action, reason) {
        return await apiCall('/admin/override-approval', {
            method: 'POST',
            body: JSON.stringify({ type, id, action, reason })
        });
    },

    // Get audit logs
    async getAuditLogs(filters = {}) {
        const params = new URLSearchParams(filters).toString();
        const response = await apiCall(`/admin/audit-logs${params ? `?${params}` : ''}`);
        return response;
    },

    // Get dashboard statistics
    async getStatistics() {
        const response = await apiCall('/admin/statistics');
        return response.statistics;
    }
};

// =====================================================
// SSO (Student Success Office) SERVICES
// =====================================================

export const ssoService = {
    // Get pending policy adherence approvals
    async getPendingApplications() {
        const response = await apiCall('/sso/pending');
        return response;
    },

    // Get all applications
    async getAllApplications(status = null) {
        const params = status ? `?status=${status}` : '';
        const response = await apiCall(`/sso/all${params}`);
        return response;
    },

    // Get single application details
    async getApplication(applicationId) {
        const response = await apiCall(`/sso/application/${applicationId}`);
        return response;
    },

    // Approve or reject policy adherence
    async processApproval(applicationId, action, notes = null) {
        return await apiCall(`/sso/approve/${applicationId}`, {
            method: 'PATCH',
            body: JSON.stringify({ action, notes })
        });
    },

    // Get statistics
    async getStatistics() {
        const response = await apiCall('/sso/statistics');
        return response;
    }
};

// Job vacancies for Student Welfare
export const welfareJobService = {
    // Get department summary with vacancies
    async getDepartmentSummary() {
        const response = await apiCall('/jobs/welfare/department-summary');
        return response;
    },

    // Get jobs for specific department with vacancy details
    async getDepartmentJobs(department) {
        const response = await apiCall(`/jobs/department-vacancies/${encodeURIComponent(department)}`);
        return response;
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
    databaseService,
    interviewService,
    dtrService,
    registrationService,
    scholarshipService,
    contractRequestService,
    adminService,
    welfareJobService,
    ssoService
};

