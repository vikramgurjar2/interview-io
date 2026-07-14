"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function PracticeSetup() {
  const router = useRouter();
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  async function handleIngest(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    try {
      const res = await fetch("/api/ingest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: text }),
      });

      const data = await res.json();

      if (!res.ok) throw new Error(data.error || "Something went wrong");

      setMessage("🚀 Experience successfully analyzed! Redirecting to your interview room...");
      
      // Give the user a brief moment to see success, then jump to the chat interface
      setTimeout(() => {
        router.push("/chat");
      }, 2000);

    } catch (err: any) {
      setMessage(`❌ Error: ${err.message}`);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-container">
      <div className="auth-card" style={{ maxWidth: "600px" }}>
        <h1 className="auth-title">Setup Interview Practice</h1>
        <p className="auth-subtitle">
          Paste your resume, professional background, or current technical stack below. 
          Our AI will map your experience to generate a customized, high-tier technical interview.
        </p>

        {message && (
          <p className="error-banner" style={{ background: message.includes("❌") ? "rgba(239, 68, 68, 0.1)" : "rgba(16, 185, 129, 0.1)", color: message.includes("❌") ? "#ef4444" : "#10b981", border: "1px solid currentColor" }}>
            {message}
          </p>
        )}

        <form onSubmit={handleIngest}>
          <div className="form-group">
            <label className="form-label">Resume / Experience Details</label>
            <textarea
              className="form-input"
              rows={10}
              required
              placeholder="Example: Vikram is a Node.js backend developer with extensive experience in Express, MySQL, PostgreSQL with pgvector, and Next.js. He specializes in architecture patterns and AI pipeline orchestration..."
              value={text}
              onChange={(e) => setText(e.target.value)}
              style={{ background: "var(--bg-main)", color: "var(--text-main)", resize: "vertical", fontFamily: "inherit", padding: "12px" }}
            />
          </div>

          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? "Processing with AI..." : "Initialize Mock Interview"}
          </button>
        </form>

        <p className="auth-footer">
          <Link href="/chat" className="auth-link">← Go straight to simulator</Link>
        </p>
      </div>
    </div>
  );
}