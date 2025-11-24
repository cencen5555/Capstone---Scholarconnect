import { useRouter } from "expo-router"
import { useUser } from "../../hooks/useUser"
import { useEffect } from "react"
import { Text } from "react-native"

const GuestOnly = ({ children }) => {
    const{ user, authChecked } = useUser()
    const router = useRouter()

    useEffect(() => {
        console.log('authChecked:', authChecked, 'user:', user);
        if (authChecked && user !== null) {
            console.log('Redirecting to login');
            router.replace('/student')
        }
    }, [user, authChecked])

    if (!authChecked || user) {
        return (
            <Text>Loading...</Text>
        )
    }

    return children
}

export default GuestOnly