import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import LoginForm from "./login-form";

export default async function LoginPage() {
  const user = await getCurrentUser();
  if (user) redirect("/chat");

  return (
    <main className="auth-page">
      <section className="auth-panel">
        <p className="eyebrow">Context Chat</p>
        <h1>Sign in to your AI workspace.</h1>
        <p className="muted">
          A dark, focused login flow backed by PostgreSQL sessions.
        </p>
        <LoginForm />
      </section>
      
    </main>
  );
}
