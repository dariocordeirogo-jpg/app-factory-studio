import { redirect } from "next/navigation";
import { currentSession } from "@/lib/pornrock/server";
import { LoginForm } from "../../components/login-form";

export const dynamic = "force-dynamic";
export const metadata = { robots: { index: false, follow: false } };

export default async function LoginPage() {
  if (await currentSession()) redirect("/pornrock/admin");
  return <LoginForm />;
}
