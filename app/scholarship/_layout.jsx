import { Stack } from 'expo-router'

export default function ScholarshipLayout() {
    return (
        <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="apply" />
            <Stack.Screen name="step1" />
            <Stack.Screen name="new-applicant" />
            <Stack.Screen name="returning-applicant" />
        </Stack>
    )
}

