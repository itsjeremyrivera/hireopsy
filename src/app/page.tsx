import { ApplyPulseApp } from "@/components/apply-pulse/apply-pulse-app";
import { AuthGate } from "@/components/auth/auth-gate";

export default function Home() {
  return <AuthGate><ApplyPulseApp /></AuthGate>;
}
