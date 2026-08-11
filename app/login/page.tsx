// import { redirect } from "next/navigation";
// import { getCurrentUser } from "@/lib/auth";
// import LoginForm from "./login-form";

// export default async function LoginPage() {
//   const user = await getCurrentUser();
//   if (user) redirect("/chat");

//   return (
//     <main className="auth-page">
//       <section className="auth-panel">
//         <p className="eyebrow">Context Chat</p>
//         <h1>Sign in to your AI workspace.</h1>
//         <p className="muted">
//           A dark, focused login flow backed by PostgreSQL sessions.
//         </p>
//         <LoginForm />
//       </section>
      
//     </main>
//   );
// }
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import LoginForm from "./login-form";
import "./auth.css";

export default async function LoginPage() {
  const user = await getCurrentUser();
  if (user) redirect("/chat");

  const waveBars = Array.from({ length: 24 });

  return (
    <main className="auth-page">
      <div className="auth-glow" aria-hidden="true" />
      <section className="auth-panel">
        <p className="eyebrow">Context Chat</p>
        <h1>Sign in to your AI workspace.</h1>
        

        <div className="wave-divider" aria-hidden="true">
          {waveBars.map((_, i) => (
            <span key={i} style={{ animationDelay: `${(i % 8) * 0.15}s` }} />
          ))}
        </div>

        <LoginForm />
      </section>
    </main>
  );
}