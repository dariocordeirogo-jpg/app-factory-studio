import { redirect } from "next/navigation";
import { currentSession } from "@/lib/pornrock/server";
import { AdminDashboard } from "../components/admin-dashboard";

export const dynamic = "force-dynamic";
export const metadata = { robots: { index: false, follow: false } };

export default async function AdminPage() {
  const session = await currentSession();
  if (!session) redirect("/pornrock/admin/login");
  return <AdminDashboard email={session.email} role={session.role} />;
}
