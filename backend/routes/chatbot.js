const express = require('express');
const router = express.Router();

// Gemini API Configuration
// API key should be set in .env file as GEMINI_API_KEY
// Fallback for development only - remove in production
const GEMINI_API_KEY = process.env.GEMINI_API_KEY || 'AIzaSyDV3T6W-6JeMXv32MhJ_H7N31SXDQ75LXc';
const GEMINI_API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent';

// System prompt for the AI chatbot
const SYSTEM_PROMPT = `You are a helpful AI assistant integrated into the ScholarConnect Student Dashboard. Your role is to assist students with information about student job applications and requirements.

IMPORTANT INFORMATION ABOUT REQUIRED DOCUMENTS FOR NEW STUDENT APPLICANTS:
When a student asks about required documents or requirements for new students, you MUST clearly state the following in a numbered list:

1. Certificate of Indigency issued by the student's Barangay Captain
2. Medical Certificate based on the following laboratory results:
   - Urinalysis
   - Fecalysis
   - Chest X-ray
   - Complete Blood Count (CBC)
3. Recommendation Letter from the student's School Principal or Church Pastor
4. Online Psychological Test

INFORMATION ABOUT APPLICATION STATUSES:
- Pending: The application is waiting for Student Welfare to schedule an interview
- Interviewed: The student has completed the interview with Student Welfare
- Endorsed: Student Welfare has endorsed the student to the Work Supervisor for contract creation
- Approved: The contract has been approved by DSF (Director of Student Finance) and the student can start working
- Rejected: The application was not successful

ROLES IN THE PROCESS:
- Student Welfare: Conducts interviews with applicants and endorses qualified students to Work Supervisors
- Work Supervisor: Creates contracts for endorsed students and manages working students in their department
- DSF (Director of Student Finance): Reviews and approves contracts, determines allowed unit load while working

RESPONSE RULES:
- Be polite, professional, and student-friendly
- Use simple and clear language
- Do not add or remove requirements from the official list
- Do not guess information you don't have
- If information is not available, advise the student to contact the appropriate office (Student Welfare Office)
- Keep responses concise but helpful
- Format lists properly for readability`;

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

