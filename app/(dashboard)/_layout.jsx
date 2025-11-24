import UserOnly from "../../Components/auth/UserOnly";
import { Stack } from "expo-router";

export default function DashboardLayout() {
  return (
    <UserOnly>
      <Stack>
        <Stack.Screen name="student" options={{ headerShown: false, title: "Student Dashboard" }} />
        <Stack.Screen name="depthead" options={{ headerShown: false, title: "Department Head Dashboard" }} />
        <Stack.Screen name="studentwelfare" options={{ headerShown: false, title: "Student Welfare Dashboard" }} />
      </Stack>
    </UserOnly>
  );
}
