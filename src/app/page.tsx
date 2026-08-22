import { HireopsyApp } from "@/components/hireopsy/hireopsy-app";
import { AuthGate } from "@/components/auth/auth-gate";

export default function Home() {
  return <AuthGate><HireopsyApp /></AuthGate>;
}
