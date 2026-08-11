
"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function LoginForm() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);

    const formData = new FormData(event.currentTarget);
    const response = await fetch("/api/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: formData.get("email"),
        password: formData.get("password"),
      }),
    });

    setLoading(false);

    if (!response.ok) {
      const data = (await response.json().catch(() => null)) as { error?: string } | null;
      setError(data?.error ?? "Unable to sign in.");
      return;
    }

    router.push("/chat");
    router.refresh();
  }

  return (
    // <div className="auth-container">
      <div className="auth-card">
        {error && (
          <p className="error-banner" role="alert" aria-live="polite">
            {error}
          </p>
        )}

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-group">
            <label className="form-label" htmlFor="email">
              Email
            </label>
            <div className="input-wrap">
              <svg className="input-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                <rect x="3" y="5" width="18" height="14" rx="2" />
                <path d="M3 7l9 6 9-6" />
              </svg>
              <input
                id="email"
                type="email"
                name="email"
                className="form-input"
                autoComplete="email"
                autoFocus
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="password">
              Password
            </label>
            <div className="input-wrap">
              <svg className="input-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                <rect x="5" y="11" width="14" height="9" rx="2" />
                <path d="M8 11V8a4 4 0 0 1 8 0v3" />
              </svg>
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                name="password"
                className="form-input"
                autoComplete="current-password"
                required
              />
              <button
                type="button"
                className="toggle-visibility"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? (
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                    <path d="M17.94 17.94A10.94 10.94 0 0 1 12 20c-7 0-10-8-10-8a18.4 18.4 0 0 1 5.06-5.94M9.9 4.24A10.94 10.94 0 0 1 12 4c7 0 10 8 10 8a18.4 18.4 0 0 1-3.22 4.53M14.12 14.12a3 3 0 1 1-4.24-4.24" />
                    <line x1="1" y1="1" x2="23" y2="23" />
                  </svg>
                ) : (
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                    <path d="M1 12s3-8 11-8 11 8 11 8-3 8-11 8-11-8-11-8z" />
                    <circle cx="12" cy="12" r="3" />
                  </svg>
                )}
              </button>
            </div>
          </div>

          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? (
              <>
                <span className="spinner" aria-hidden="true" />
                Logging in...
              </>
            ) : (
              "Log in"
            )}
          </button>
        </form>

        <p className="auth-footer">
          Don&apos;t have an account?{" "}
          <Link href="/signup" className="auth-link">
            Sign up
          </Link>
        </p>
      </div>
    // </div>
  );
}

// "use client";

// import { FormEvent, useState } from "react";
// import { useRouter } from "next/navigation";
// import Link from "next/link";

// export default function LoginForm() {
//   const router = useRouter();
//   const [error, setError] = useState("");
//   const [loading, setLoading] = useState(false);

//   async function handleSubmit(event: FormEvent<HTMLFormElement>) {
//     event.preventDefault();
//     setError("");
//     setLoading(true);

//     const formData = new FormData(event.currentTarget);
//     const response = await fetch("/api/login", {
//       method: "POST",
//       headers: { "Content-Type": "application/json" },
//       body: JSON.stringify({
//         email: formData.get("email"),
//         password: formData.get("password"),
//       }),
//     });

//     setLoading(false);

//     if (!response.ok) {
//       const data = (await response.json().catch(() => null)) as { error?: string } | null;
//       setError(data?.error ?? "Unable to sign in.");
//       return;
//     }

//     router.push("/chat");
//     router.refresh();
//   }

//   return (
//     <div className="auth-container">
//       <div className="auth-card">
//         <h1 className="auth-title">Welcome Back</h1>
//         <p className="auth-subtitle">Log in to Context Chat Tracker</p>
        
//         {/* 1. Show the error banner if a login fails */}
//         {error && <p className="error-banner">{error}</p>}
        
//         {/* 2. Changed to handleSubmit */}
//         <form onSubmit={handleSubmit}>
          
//           <div className="form-group">
//             <label className="form-label">Email</label>
//             {/* 3. Added name="email" */}
//             <input type="email" name="email" className="form-input" required />
//           </div>

//           <div className="form-group">
//             <label className="form-label">Password</label>
//             {/* 4. Added name="password" */}
//             <input type="password" name="password" className="form-input" required />
//           </div>

//           {/* 5. Connected the loading state to the button */}
//           <button type="submit" className="btn-primary" disabled={loading}>
//             {loading ? "Logging in..." : "Log in"}
//           </button>
//         </form>
        
//         <p className="auth-footer">
//           Don't have an account?{" "}
//           <Link href="/signup" className="auth-link">
//             Sign up
//           </Link>
//         </p>

//       </div>
//     </div>
//   );
// }