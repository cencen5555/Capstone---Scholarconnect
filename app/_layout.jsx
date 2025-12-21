import { StyleSheet } from 'react-native'
import { Stack } from 'expo-router'
import { UserProvider } from '../contexts/UserContext'

const RootLayout = () => {
    return (    
      <UserProvider>
        <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="index" />
            <Stack.Screen name="(auth)/login" />
            <Stack.Screen name="(auth)/register" />
            <Stack.Screen name="(dashboard)" />
        </Stack>
      </UserProvider>
    )
}

export default RootLayout

const styles = StyleSheet.create({})
