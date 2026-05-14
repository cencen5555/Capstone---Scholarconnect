import { createContext, useState, useEffect } from 'react'
import { authService, userService, profileService } from "../lib/api"
import { useRouter, useSegments } from 'expo-router'
import AsyncStorage from '@react-native-async-storage/async-storage'

export const UserContext = createContext()

// Token storage keys (must match api.js)
const TOKEN_KEY = 'auth_token';
const USER_KEY = 'user_data';

export function UserProvider({ children }) {
    const [user, setUser] = useState(null)
    const [userProfile, setUserProfile] = useState(null)
    const [authChecked, setAuthChecked] = useState(false)
    const router = useRouter()
    const segments = useSegments()

    // Get the dashboard route based on user role
    const getDashboardRoute = (role) => {
        console.log('getDashboardRoute called with role:', role, 'type:', typeof role)
        
        switch (role) {
            case 'student':
                console.log('Routing to student dashboard')
                return '/(dashboard)/student'
            case 'work_supervisor':
                console.log('Routing to work supervisor dashboard')
                return '/(dashboard)/worksupervisor'
            case 'student_welfare':
                console.log('Routing to student welfare dashboard')
                return '/(dashboard)/studentwelfare'
            case 'finance_office':
                console.log('Routing to finance office dashboard')
                return '/(dashboard)/finance'
            case 'dsf':
                console.log('Routing to DSF dashboard')
                return '/(dashboard)/dsf'
            case 'admin':
                console.log('Routing to Admin dashboard')
                return '/(dashboard)/admin'
            case 'sso':
                console.log('Routing to SSO dashboard')
                return '/(dashboard)/sso'
            default:
                console.log('Unknown role, defaulting to student dashboard')
                return '/(dashboard)/student'
        }
    }

    async function login(email, password) {
        try {
            // Hardcoded Student Welfare credentials
            if (email.toLowerCase() === 'penny@aup.edu.ph' && password === 'test1234') {
                const hardcodedUser = {
                    id: 'welfare-001',
                    email: 'Penny@aup.edu.ph',
                    role: 'student_welfare',
                    full_name: 'Penny Welfare Officer',
                    department: 'Student Welfare Office'
                }
                
                console.log('Hardcoded Student Welfare login')
                
                // Store a special token for the hardcoded user so API calls can work
                const specialToken = 'welfare-hardcoded-token-' + Date.now()
                await AsyncStorage.setItem(TOKEN_KEY, specialToken)
                await AsyncStorage.setItem(USER_KEY, JSON.stringify(hardcodedUser))
                
                setUser(hardcodedUser)
                setUserProfile(hardcodedUser)
                
                const dashboardRoute = getDashboardRoute('student_welfare')
                console.log('Navigating to:', dashboardRoute)
                
                setTimeout(() => {
                    router.replace(dashboardRoute)
                }, 100)
                
                return { success: true, user: hardcodedUser, token: specialToken }
            }
            
            const response = await authService.login(email, password)
            
            console.log('Login response:', JSON.stringify(response, null, 2))
            
            if (response.success && response.user) {
                const userRole = response.user.role
                console.log('User role:', userRole)
                
                setUser(response.user)
                setUserProfile(response.user)
                
                // Navigate to appropriate dashboard based on role
                const dashboardRoute = getDashboardRoute(userRole)
                console.log('Navigating to:', dashboardRoute)
                
                // Small delay to ensure state is set before navigation
                setTimeout(() => {
                    router.replace(dashboardRoute)
                }, 100)
            }
            
            return response

        } catch (error) {
            throw Error(error.message)
        }
    }

    async function register(email, password, role = 'student', userData = {}) {
        try {
            const registerData = {
                email,
                password,
                role,
                fullName: userData.fullName || '',
                studentId: userData.studentId || '',
                major: userData.major || '',
                yearOfStudy: userData.yearOfStudy || '',
                gpa: userData.gpa || null,
                phoneNumber: userData.phoneNumber || '',
                department: userData.department || ''
            }
            
            const response = await authService.register(registerData)
            return response
            
        } catch (error) {
            throw Error(error.message)
        }
    }

    async function logout() {
        await authService.logout()
        setUser(null)
        setUserProfile(null)
        router.replace('/')
    }

    async function getInitialUserValue() {
        try {
            // Check if user is logged in
            const isLoggedIn = await authService.isLoggedIn()
            
            if (isLoggedIn) {
                // Get current user from API
                const currentUser = await authService.getCurrentUser()
                setUser(currentUser)
                setUserProfile(currentUser)
            } else {
                setUser(null)
                setUserProfile(null)
            }
        } catch (error) {
            console.log('Auth check error:', error.message)
            setUser(null)
            setUserProfile(null)
        } finally {
            setAuthChecked(true)
        }
    }

    useEffect(() => {
        getInitialUserValue()
    }, [])

    // Protect routes based on authentication and auto-redirect to correct dashboard
    useEffect(() => {
        if (!authChecked) return

        const inAuthGroup = segments[0] === '(auth)'
        const inDashboardGroup = segments[0] === '(dashboard)'
        const isIndexPage = segments.length === 0 || (segments.length === 1 && segments[0] === '')

        if (!user && inDashboardGroup) {
            // User is not logged in but trying to access dashboard
            console.log('Not authenticated, redirecting to login')
            router.replace('/(auth)/login')
        } else if (user && (inAuthGroup || isIndexPage)) {
            // User is logged in but on auth pages or index, redirect to their dashboard
            const dashboardRoute = getDashboardRoute(user.role)
            console.log('Authenticated user on auth/index page, redirecting to:', dashboardRoute)
            router.replace(dashboardRoute)
        }
    }, [user, segments, authChecked])

    return (
        <UserContext.Provider value={{ 
            user, 
            userProfile, 
            login, 
            register, 
            logout, 
            authChecked,
            getDashboardRoute 
        }}>
            {children}
        </UserContext.Provider>
    );
}
