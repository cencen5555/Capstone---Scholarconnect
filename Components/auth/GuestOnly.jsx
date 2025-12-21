import { useRouter } from "expo-router"
import { useUser } from "../../hooks/useUser"
import { useEffect } from "react"
import { View, Text, ActivityIndicator, StyleSheet } from "react-native"

const GuestOnly = ({ children }) => {
    const { user, authChecked, getDashboardRoute } = useUser()
    const router = useRouter()

    useEffect(() => {
        console.log('GuestOnly - authChecked:', authChecked, 'user:', user);
        if (authChecked && user !== null) {
            // Redirect to role-specific dashboard
            const dashboardRoute = getDashboardRoute(user.role)
            console.log('User already logged in, redirecting to:', dashboardRoute);
            router.replace(dashboardRoute)
        }
    }, [user, authChecked])

    if (!authChecked) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#667eea" />
                <Text style={styles.loadingText}>Checking authentication...</Text>
            </View>
        )
    }

    if (user) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#667eea" />
                <Text style={styles.loadingText}>Redirecting to dashboard...</Text>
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

export default GuestOnly