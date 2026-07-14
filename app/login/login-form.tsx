"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function LoginForm() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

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
    <div className="auth-container">
      <div className="auth-card">
        <h1 className="auth-title">Welcome Back</h1>
        <p className="auth-subtitle">Log in to Context Chat Tracker</p>
        
        {/* 1. Show the error banner if a login fails */}
        {error && <p className="error-banner">{error}</p>}
        
        {/* 2. Changed to handleSubmit */}
        <form onSubmit={handleSubmit}>
          
          <div className="form-group">
            <label className="form-label">Email</label>
            {/* 3. Added name="email" */}
            <input type="email" name="email" className="form-input" required />
          </div>

          <div className="form-group">
            <label className="form-label">Password</label>
            {/* 4. Added name="password" */}
            <input type="password" name="password" className="form-input" required />
          </div>

          {/* 5. Connected the loading state to the button */}
          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? "Logging in..." : "Log in"}
          </button>
        </form>
        
        <p className="auth-footer">
          Don't have an account?{" "}
          <Link href="/signup" className="auth-link">
            Sign up
          </Link>
        </p>

      </div>
    </div>
  );
}