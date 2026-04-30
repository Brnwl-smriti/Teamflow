import { useState } from "react";
import type { FormEvent } from "react";
import { api } from "../api";
import type { User } from "../App";

type Props = {
  onAuthSuccess: (token: string, user: User) => void;
};

export function AuthPage({ onAuthSuccess }: Props) {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"ADMIN" | "MEMBER">("MEMBER");
  const [error, setError] = useState("");

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    try {
      const path = mode === "login" ? "/auth/login" : "/auth/signup";
      const payload = mode === "login" ? { email, password } : { name, email, password, role };
      const res = await api.post(path, payload);
      onAuthSuccess(res.data.token, res.data.user);
    } catch (err: any) {
      setError(err?.response?.data?.message || "Authentication failed");
    }
  };

  return (
    <div className="auth">
      <h2>{mode === "login" ? "🔐 Welcome Back" : "✨ Create Account"}</h2>
      <form onSubmit={submit}>
        {mode === "signup" && (
          <div className="form-group">
            <label className="form-label">👤 Full Name</label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter your full name"
              required
            />
          </div>
        )}

        <div className="form-group">
          <label className="form-label">📧 Email Address</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Enter your email"
            required
          />
        </div>

        <div className="form-group">
          <label className="form-label">🔒 Password</label>
          <input
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter your password"
            type="password"
            required
          />
        </div>

        {mode === "signup" && (
          <div className="form-group">
            <label className="form-label">👑 Account Type</label>
            <select value={role} onChange={(e) => setRole(e.target.value as "ADMIN" | "MEMBER")}>
              <option value="MEMBER">👥 Team Member</option>
              <option value="ADMIN">👑 Administrator</option>
            </select>
          </div>
        )}

        <button type="submit" className="btn btn-primary" disabled={false}>
          {mode === "login" ? "🚀 Sign In" : "🎯 Create Account"}
        </button>
      </form>

      {error && <div className="error">{error}</div>}

      <div className="auth-toggle">
        <button onClick={() => setMode(mode === "login" ? "signup" : "login")}>
          {mode === "login" ? "New here? Create an account ✨" : "Already have an account? Sign in 🔐"}
        </button>
      </div>
    </div>
  );
}
