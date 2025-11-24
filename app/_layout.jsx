import { StyleSheet, Text, View} from 'react-native'
import { Stack } from 'expo-router'
import { UserProvider } from '../contexts/UserContext'

const RootLayout = () => {

    return (    
      <UserProvider>
        <Stack>
            <Stack.Screen name="index" options={{ title: 'Home'}} />
            <Stack.Screen name="(auth)/login" options={{ title: 'Login', headerShown: false}} />
            <Stack.Screen name="(auth)/register" options={{ title: 'Register', headerShown: false}} />
          </Stack>
      </UserProvider>
      
    )
}

export default RootLayout

const styles = StyleSheet.create({})