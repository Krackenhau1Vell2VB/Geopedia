import { useState } from "react";
import "./App.css";

export default function AuthPage({ onLogin }) {
  const [isLogin, setIsLogin] = useState(true);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (!username.trim() || !password.trim()) {
      setError("Please fill in all fields.");
      return;
    }

    setLoading(true);

    try {
      if (isLogin) {
        const res = await fetch(
          `http://localhost:3003/users?username=${encodeURIComponent(
            username
          )}&password=${encodeURIComponent(password)}`
        );
        const users = await res.json();

        if (users.length > 0) {
          onLogin(users[0]);
        } else {
          setError("Invalid username or password.");
        }
      } else {
        const checkRes = await fetch(
          `http://localhost:3003/users?username=${encodeURIComponent(username)}`
        );
        const existing = await checkRes.json();

        if (existing.length > 0) {
          setError("Username already taken.");
          setLoading(false);
          return;
        }

        const createRes = await fetch("http://localhost:3003/users", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ username, password }),
        });
        const newUser = await createRes.json();

        onLogin(newUser);
      }
    } catch (err) {
      console.error(err);
      setError("Failed to connect to the server. Is json-server running?");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-container">
      <div className="auth-card">
        <div className="auth-header">
          <h2><span>🌍</span> Geopedia</h2>
          <p>{isLogin ? "Welcome back!" : "Create your account"}</p>
        </div>

        {error && <div className="auth-error">{error}</div>}

        <form onSubmit={handleSubmit} className="auth-form">
          <div className="auth-field">
            <label>Username</label>
            <input
              type="text"
              placeholder="Enter your username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoFocus
            />
          </div>
          <div className="auth-field">
            <label>Password</label>
            <input
              type="password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <button type="submit" className="auth-submit" disabled={loading}>
            {loading ? "Please wait..." : isLogin ? "Log In" : "Register"}
          </button>
        </form>

        <div className="auth-toggle">
          {isLogin ? "Don't have an account? " : "Already have an account? "}
          <button
            onClick={() => {
              setIsLogin(!isLogin);
              setError("");
            }}
          >
            {isLogin ? "Sign up" : "Log in"}
          </button>
        </div>
      </div>
    </div>
  );
}
