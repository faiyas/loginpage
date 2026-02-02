import { useState } from "react";
import api from "../api/endpoint";
import { useNavigate } from "react-router-dom";
import "./Auth.css";

function Login() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const nav = useNavigate();

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await api.post("login/", { username, password });
      if (res.data.role === "admin") {
        nav("/admin", { state: { username: res.data.username } });
      } else {
        nav("/dashboard", { state: { username: res.data.username } });
      }
    } catch (err) {
      alert(err.response?.data?.error || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page-container">
      <div className="card">
        <h2>👋 Welcome Back</h2>

        <form onSubmit={submit}>
          <input
            placeholder="Username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
          />
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          <button disabled={loading}>
            {loading ? "Logging in..." : "Login"}
          </button>
        </form>

        <p style={{ marginTop: "20px", color: "#666" }}>
          Don't have an account?{" "}
          <a href="/signup" style={{ color: "#667eea", fontWeight: 600 }}>
            Sign up
          </a>
        </p>
      </div>
    </div>
  );
}
export default Login;
