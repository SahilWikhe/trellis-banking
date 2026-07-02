import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions, isAdminEmail } from "@/lib/auth";
import { db } from "@/lib/db";
import { OnboardingForm } from "@/components/onboarding-form";

export default async function OnboardingPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/signin");
  const existing = await db.business.findUnique({ where: { userId: session.user.id } });
  if (existing) redirect("/dashboard");
  return <><div><div className="eyebrow">Account application</div><h1 className="page-title" style={{ marginTop: 10 }}>Tell us about your business.</h1><p className="page-subtitle">This information creates a sandbox business entity with Column.</p></div><OnboardingForm email={session.user.email || ""} admin={session.user.role === "ADMIN" || isAdminEmail(session.user.email)}/></>;
}
