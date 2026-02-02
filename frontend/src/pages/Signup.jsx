import { useState } from "react";
import api from "../api/endpoint";
import { useNavigate } from "react-router-dom";
import "./Auth.css";

function Signup() {
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("employee");
  const [loading, setLoading] = useState(false);
  const nav = useNavigate();

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post("register/", { username, email, password, role });
      localStorage.setItem("username", username);
      nav("/register-face");
    } catch (err) {
      alert(err.response?.data?.error || "Signup failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page-container">
      <div className="card">
        <h2>🚀 Create Account</h2>

        <form onSubmit={submit}>
          <input
            placeholder="Username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
          />
          <input
            type="email"
            placeholder="Email Address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          <div style={{ textAlign: "left" }}>
            <label
              style={{
                display: "block",
                marginBottom: "8px",
                fontWeight: 600,
                color: "#333",
              }}
            >
              Role
            </label>
            <select
              onChange={(e) => setRole(e.target.value)}
              value={role}
              required
            >
              <option value="employee">👤 Employee</option>
              <option value="admin">👨‍💼 Admin</option>
            </select>
          </div>
          <button disabled={loading}>
            {loading ? "Creating Account..." : "Create Account"}
          </button>
        </form>

        <p style={{ marginTop: "20px", color: "#666" }}>
          Already have an account?{" "}
          <a href="/login" style={{ color: "#667eea", fontWeight: 600 }}>
            Login here
          </a>
        </p>
      </div>
    </div>
  );
}
export default Signup;
