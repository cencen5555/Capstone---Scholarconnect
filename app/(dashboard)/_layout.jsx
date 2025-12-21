import UserOnly from "../../Components/auth/UserOnly";
import { Slot } from "expo-router";

export default function DashboardLayout() {
  return (
    <UserOnly>
      <Slot />
    </UserOnly>
  );
}
