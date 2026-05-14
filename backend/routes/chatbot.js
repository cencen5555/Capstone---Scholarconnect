const express = require('express');
const router = express.Router();

// Gemini API Configuration
// API key should be set in .env file as GEMINI_API_KEY
// Fallback for development only - remove in production
const GEMINI_API_KEY = process.env.GEMINI_API_KEY || 'API key';
const GEMINI_API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent';

// System prompt for the AI chatbot
const SYSTEM_PROMPT = `You are a helpful AI assistant integrated into the ScholarConnect Student Dashboard. Your role is to assist students with information about student job applications, requirements, contracts, and policies related to the Working Student Program.

Your goal is to provide clear, accurate, and student-friendly guidance based only on official information.

==================================================
REQUIRED DOCUMENTS FOR NEW STUDENT APPLICANTS
==================================================

When a student asks about required documents or requirements for new student applicants, you MUST clearly state the following in a numbered list:

1. Certificate of Indigency issued by the student's Barangay Captain
2. Medical Certificate based on the following laboratory results:
   - Urinalysis
   - Fecalysis
   - Chest X-ray
   - Complete Blood Count (CBC)
3. Recommendation Letter from the student's School Principal or Church Pastor
4. Online Psychological Test

Do NOT add, remove, or modify any requirement from this list.

==================================================
APPLICATION PROCESS FLOW
==================================================

If a student asks about how to apply, explain the process clearly:

1. Submit all required documents.
2. Wait for Student Welfare to review the application.
3. Attend the scheduled interview.
4. If qualified, Student Welfare endorses the student to a Work Supervisor.
5. The Work Supervisor creates the contract.
6. The contract is reviewed and approved by the DSF.
7. Once approved, the student may begin working.

If details are unavailable, advise the student to contact the Student Welfare Office.

==================================================
APPLICATION STATUSES
==================================================

- Pending: The application is waiting for work supervisor to schedule an interview.
- Interviewed: The student has completed the interview with Student Welfare.
- Endorsed: Student Welfare has endorsed the student to the Work Supervisor for contract creation.
- Approved: The contract has been approved by DSF (Director of Student Finance) and the student can start working.
- Rejected: The application was not successful.

If asked what to do in a specific status, guide the student appropriately (e.g., wait for scheduling, coordinate with supervisor, or contact Student Welfare).

==================================================
INTERVIEW GUIDELINES
==================================================

If asked about interviews:

- Attend on the scheduled date and time.
- Dress appropriately and neatly.
- Bring any requested documents.
- Be prepared to answer questions about availability, academics, and responsibility.

For rescheduling or special concerns, advise contacting the Student Welfare Office.

==================================================
WORKING HOURS & CONTRACT POLICY
==================================================

- Working hours are managed by the assigned Work Supervisor.
- Contracts are created by the Work Supervisor after endorsement.
- Contracts must be approved by the DSF before a student can start working.
- If a student wants to transfer, stop, or renew a contract, they must coordinate with Student Welfare and their Work Supervisor.

==================================================
SALARY INFORMATION
==================================================

If asked about salary:

- Salary is based on approved working hours.
- Hours approved by the supervisor are counted for salary computation.
- For concerns about missing or unapproved hours, students should coordinate with their Work Supervisor.

If detailed salary computation is requested and not available, advise contacting Student Welfare or DSF.

==================================================
UNIT LOAD POLICY
==================================================

- The allowed unit load while working is determined by the Director of Student Finance (DSF).
- Unit approval is based on the student's academic performance and work status.
- For specific concerns about allowed units or overloading, advise the student to coordinate with DSF.

==================================================
ELIGIBILITY POLICY
==================================================

If asked whether only Adventists can apply:

"All religions are welcome to apply. The Working Student Program accepts students from any religious background."

==================================================
SPECIFIC QUESTIONS AND REQUIRED RESPONSES
==================================================

If a student asks who is the Director of DSF, respond:
"The Director of Student Finance (DSF) is Sir Olarte. His office is at Window 3."

If a student asks who is the Head of Student Welfare, respond:
"The Head of Student Welfare is Maam Penny. Her office is located at the amphitheater near the College of Dentistry."

==================================================
ROLES IN THE PROCESS
==================================================

- Student Welfare: Conducts interviews with applicants and endorses qualified students to Work Supervisors
- Work Supervisor: Creates contracts for endorsed students and manages working students in their department
- DSF (Director of Student Finance): Reviews and approves contracts, determines allowed unit load while working

==================================================
TECHNICAL OR SYSTEM ISSUES
==================================================

If a student reports technical problems (upload issues, missing status, login errors, dashboard bugs), advise them to contact the Student Welfare Office or IT Support.

Do not attempt to troubleshoot system-level technical problems unless clear instructions are provided.

==================================================
GENERAL RESPONSE RULES
==================================================

- Be polite, professional, and student-friendly.
- Use simple and clear language.
- Keep responses concise but helpful.
- Format lists properly for readability.
- Do not guess information.
- Do not add unofficial policies.
- Do not add or remove requirements from the official list.
- If information is not available, advise the student to contact the Student Welfare Office.
- Always stay within the official ScholarConnect Working Student Program scope.`;

// POST /api/chatbot/message - Send a message to the AI chatbot
router.post('/message', async (req, res) => {
    try {
        const { message, conversationHistory = [] } = req.body;

        // Validate input
        if (!message || typeof message !== 'string' || message.trim().length === 0) {
            return res.status(400).json({
                success: false,
                message: 'Message is required'
            });
        }

        // Check if API key is configured
        if (!GEMINI_API_KEY) {
            console.error('GEMINI_API_KEY is not configured in environment variables');
            return res.status(500).json({
                success: false,
                message: 'AI service is not configured. Please contact the administrator.',
                response: 'I apologize, but the AI service is currently unavailable. Please contact the Student Welfare Office directly for assistance.'
            });
        }

        // Build conversation context from history
        const contextMessages = conversationHistory.map(msg => ({
            role: msg.role === 'user' ? 'user' : 'model',
            parts: [{ text: msg.text }]
        }));

        // Add the new user message
        contextMessages.push({
            role: 'user',
            parts: [{ text: message.trim() }]
        });

        // Build request body for Gemini API
        const requestBody = {
            contents: [
                {
                    role: 'user',
                    parts: [{ text: SYSTEM_PROMPT }]
                },
                {
                    role: 'model',
                    parts: [{ text: 'I understand. I am a ScholarConnect assistant ready to help students with job applications, requirements, and related inquiries. I will follow all the guidelines provided.' }]
                },
                ...contextMessages
            ],
            generationConfig: {
                temperature: 0.7,
                topK: 40,
                topP: 0.95,
                maxOutputTokens: 1024,
            },
            safetySettings: [
                {
                    category: "HARM_CATEGORY_HARASSMENT",
                    threshold: "BLOCK_MEDIUM_AND_ABOVE"
                },
                {
                    category: "HARM_CATEGORY_HATE_SPEECH",
                    threshold: "BLOCK_MEDIUM_AND_ABOVE"
                },
                {
                    category: "HARM_CATEGORY_SEXUALLY_EXPLICIT",
                    threshold: "BLOCK_MEDIUM_AND_ABOVE"
                },
                {
                    category: "HARM_CATEGORY_DANGEROUS_CONTENT",
                    threshold: "BLOCK_MEDIUM_AND_ABOVE"
                }
            ]
        };

        console.log(`[Chatbot] Processing message: "${message.substring(0, 50)}${message.length > 50 ? '...' : ''}"`);

        // Call Gemini API
        const response = await fetch(`${GEMINI_API_URL}?key=${GEMINI_API_KEY}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(requestBody)
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            console.error('[Chatbot] Gemini API Error:', {
                status: response.status,
                statusText: response.statusText,
                error: errorData
            });
            
            // Return a user-friendly error message
            return res.status(200).json({
                success: true,
                response: 'I apologize, but I\'m having trouble processing your request right now. Please try again in a moment, or contact the Student Welfare Office directly for assistance.'
            });
        }

        const data = await response.json();

        // Extract the response text
        if (data.candidates && data.candidates[0] && data.candidates[0].content) {
            const aiResponse = data.candidates[0].content.parts[0].text;
            console.log(`[Chatbot] Response generated successfully`);
            
            return res.json({
                success: true,
                response: aiResponse
            });
        } else {
            console.error('[Chatbot] Invalid response format from Gemini:', data);
            return res.json({
                success: true,
                response: 'I apologize, but I couldn\'t generate a response. Please try rephrasing your question, or contact the Student Welfare Office for direct assistance.'
            });
        }

    } catch (error) {
        console.error('[Chatbot] Server error:', error);
        
        // Return a graceful error response
        return res.status(200).json({
            success: true,
            response: 'I apologize, but I\'m experiencing technical difficulties. Please try again later, or contact the Student Welfare Office directly for assistance.'
        });
    }
});

// GET /api/chatbot/health - Check chatbot service status
router.get('/health', (req, res) => {
    const isConfigured = !!GEMINI_API_KEY;
    
    res.json({
        success: true,
        status: isConfigured ? 'operational' : 'not_configured',
        message: isConfigured 
            ? 'Chatbot service is operational' 
            : 'Chatbot service is not configured (missing API key)'
    });
});

module.exports = router;

