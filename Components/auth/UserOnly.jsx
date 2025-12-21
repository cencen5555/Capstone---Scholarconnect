import { useRouter, useSegments } from "expo-router"
import { useUser } from "../../hooks/useUser"
import { useEffect } from "react"
import { View, Text, ActivityIndicator, StyleSheet } from "react-native"

const UserOnly = ({ children }) => {
    const { user, authChecked, getDashboardRoute } = useUser()
    const router = useRouter()
    const segments = useSegments()

    useEffect(() => {
        console.log('UserOnly - authChecked:', authChecked, 'user:', user);
        
        if (authChecked && user === null) {
            console.log('User not logged in, redirecting to login');
            router.replace('/(auth)/login')
            return
        }

        // Check if user is trying to access wrong dashboard
        if (authChecked && user) {
            const currentRoute = segments.join('/')
            const correctDashboard = getDashboardRoute(user.role)
            
            // Map of dashboard routes to allowed roles
            const dashboardRoleMap = {
                'student': 'student',
                'worksupervisor': 'work_supervisor',
                'studentwelfare': 'student_welfare',
                'finance': 'finance_office',
                'dsf': 'dsf',
            }
            
            // Check if user is on a dashboard page that doesn't match their role
            const currentDashboard = segments[1] // e.g., 'student', 'worksupervisor', etc.
            if (currentDashboard && dashboardRoleMap[currentDashboard]) {
                const allowedRole = dashboardRoleMap[currentDashboard]
                if (user.role !== allowedRole && currentDashboard !== 'student-profile') {
                    console.log(`Role mismatch: User role ${user.role} trying to access ${currentDashboard}`);
                    console.log('Redirecting to correct dashboard:', correctDashboard);
                    router.replace(correctDashboard)
                }
            }
        }
    }, [user, authChecked, segments])

    if (!authChecked) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#667eea" />
                <Text style={styles.loadingText}>Loading...</Text>
            </View>
        )
    }

    if (!user) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#667eea" />
                <Text style={styles.loadingText}>Redirecting to login...</Text>
            </View>
        )
    }

    return children
}

const styles = StyleSheet.create({
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#f8f9fa',
    },
    loadingText: {
        marginTop: 12,
        fontSize: 16,
        color: '#666',
    },
})

export default UserOnly