import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/endpoint";
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import "./Auth.css";

function AdminDashboard() {
  const navigate = useNavigate();
  const [users, setUsers] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [newUser, setNewUser] = useState({
    username: "",
    email: "",
    password: "",
    role: "employee",
  });
  const [summary, setSummary] = useState([]);
  const [loading, setLoading] = useState(false);

  // Check authentication
  useEffect(() => {
    const username = localStorage.getItem("username");
    if (!username) {
      navigate("/");
    }
  }, [navigate]);

  const COLORS = {
    Present: "#28a745",
    "Half Day": "#ffc107",
    Absent: "#dc3545",
  };

  useEffect(() => {
    loadAll();
    loadSummary();
  }, []);

  const loadAll = () => {
    api.get("admin/users/").then((res) => setUsers(res.data));
    api.get("admin/attendance/").then((res) => setAttendance(res.data));
  };

  const loadSummary = () => {
    api.get("admin/summary/").then((res) => {
      setSummary([
        { name: "Present", value: res.data.present },
        { name: "Half Day", value: res.data.half_day },
        { name: "Absent", value: res.data.absent },
      ]);
    });
  };

  const createUser = async () => {
    setLoading(true);
    try {
      await api.post("admin/create-user/", newUser);
      alert("✓ User Created Successfully");
      setNewUser({ username: "", email: "", password: "", role: "employee" });
      loadAll();
      loadSummary();
    } catch (err) {
      alert("✗ Error: " + err.response?.data?.error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="dashboard">
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "30px",
        }}
      >
        <h2>👨‍💼 Admin Dashboard</h2>
        <button
          onClick={() => {
            localStorage.clear();
            window.location.href = "/login";
          }}
          style={{ background: "#dc3545", marginRight: 0 }}
        >
          🚪 Logout
        </button>
      </div>

      {/* SUMMARY CARDS */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
          gap: "15px",
          marginBottom: "30px",
        }}
      >
        {summary.map((item) => (
          <div
            key={item.name}
            style={{
              background: "white",
              padding: "20px",
              borderRadius: "12px",
              boxShadow: "0 4px 15px rgba(0, 0, 0, 0.08)",
              textAlign: "center",
              borderTop: `4px solid ${COLORS[item.name]}`,
            }}
          >
            <p style={{ color: "#999", fontSize: "12px", margin: 0 }}>
              {item.name}
            </p>
            <h2 style={{ color: COLORS[item.name], margin: "10px 0 0" }}>
              {item.value}
            </h2>
          </div>
        ))}
        <div
          style={{
            background: "white",
            padding: "20px",
            borderRadius: "12px",
            boxShadow: "0 4px 15px rgba(0, 0, 0, 0.08)",
            textAlign: "center",
            borderTop: "4px solid #667eea",
          }}
        >
          <p style={{ color: "#999", fontSize: "12px", margin: 0 }}>
            Total Users
          </p>
          <h2 style={{ color: "#667eea", margin: "10px 0 0" }}>
            {users.length}
          </h2>
        </div>
      </div>

      {/* PIE CHART */}
      {summary.length > 0 && (
        <div
          style={{
            background: "white",
            padding: "25px",
            borderRadius: "12px",
            boxShadow: "0 4px 15px rgba(0, 0, 0, 0.08)",
            marginBottom: "30px",
            textAlign: "center",
          }}
        >
          <h3 style={{ marginBottom: "20px" }}>📊 Attendance Summary</h3>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={summary}
                dataKey="value"
                cx="50%"
                cy="50%"
                outerRadius={100}
                label
              >
                {summary.map((entry) => (
                  <Cell key={`cell-${entry.name}`} fill={COLORS[entry.name]} />
                ))}
              </Pie>
              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* CREATE USER SECTION */}
      <div
        style={{
          background: "white",
          padding: "25px",
          borderRadius: "12px",
          boxShadow: "0 4px 15px rgba(0, 0, 0, 0.08)",
          marginBottom: "30px",
        }}
      >
        <h3 style={{ marginBottom: "20px" }}>➕ Create New User</h3>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
            gap: "12px",
          }}
        >
          <input
            placeholder="Username"
            value={newUser.username}
            onChange={(e) =>
              setNewUser({ ...newUser, username: e.target.value })
            }
            style={{ margin: 0 }}
          />
          <input
            type="email"
            placeholder="Email"
            value={newUser.email}
            onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
            style={{ margin: 0 }}
          />
          <input
            type="password"
            placeholder="Password"
            value={newUser.password}
            onChange={(e) =>
              setNewUser({ ...newUser, password: e.target.value })
            }
            style={{ margin: 0 }}
          />
          <select
            value={newUser.role}
            onChange={(e) => setNewUser({ ...newUser, role: e.target.value })}
            style={{ margin: 0 }}
          >
            <option value="employee">👤 Employee</option>
            <option value="admin">👨‍💼 Admin</option>
          </select>
        </div>
        <button
          onClick={createUser}
          disabled={loading}
          style={{
            marginTop: "15px",
            marginRight: 0,
            background: loading
              ? "#ccc"
              : "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
          }}
        >
          {loading ? "⏳ Creating..." : "✓ Create User"}
        </button>
      </div>

      {/* USERS LIST */}
      <div
        style={{
          background: "white",
          padding: "25px",
          borderRadius: "12px",
          boxShadow: "0 4px 15px rgba(0, 0, 0, 0.08)",
          marginBottom: "30px",
        }}
      >
        <h3 style={{ marginBottom: "15px" }}>👥 Users ({users.length})</h3>
        {users.length > 0 ? (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(250px, 1fr))",
              gap: "15px",
            }}
          >
            {users.map((u, i) => (
              <div
                key={i}
                style={{
                  background: "#f8f9fa",
                  padding: "15px",
                  borderRadius: "8px",
                  borderLeft: `4px solid ${u.role === "admin" ? "#667eea" : "#28a745"}`,
                }}
              >
                <p style={{ margin: 0, fontWeight: 600, color: "#333" }}>
                  {u.username}
                </p>
                <p
                  style={{ margin: "5px 0 0", color: "#666", fontSize: "12px" }}
                >
                  Role:{" "}
                  <span
                    style={{
                      background: u.role === "admin" ? "#667eea" : "#28a745",
                      color: "white",
                      padding: "2px 8px",
                      borderRadius: "12px",
                      fontSize: "11px",
                    }}
                  >
                    {u.role.toUpperCase()}
                  </span>
                </p>
              </div>
            ))}
          </div>
        ) : (
          <div className="info-text">ℹ️ No users created yet.</div>
        )}
      </div>

      {/* ATTENDANCE TABLE */}
      <div
        style={{
          background: "white",
          padding: "25px",
          borderRadius: "12px",
          boxShadow: "0 4px 15px rgba(0, 0, 0, 0.08)",
        }}
      >
        <h3 style={{ marginBottom: "20px" }}>📋 Attendance Records</h3>
        {attendance.length > 0 ? (
          <div style={{ overflowX: "auto" }}>
            <table>
              <thead>
                <tr>
                  <th>User</th>
                  <th>Date</th>
                  <th>Clock In</th>
                  <th>Clock Out</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {attendance.map((a, i) => (
                  <tr key={i}>
                    <td style={{ fontWeight: 600 }}>{a.user}</td>
                    <td>{a.date}</td>
                    <td>{a.clock_in || "—"}</td>
                    <td>{a.clock_out || "—"}</td>
                    <td>
                      <span
                        className={`status-badge status-${a.status.toLowerCase().replace(" ", "-")}`}
                      >
                        {a.status}
                      </span>
                    </td>
                    <td>
                      <button
                        onClick={async () => {
                          await api.put(`admin/update-attendance/${a.id}/`, {
                            clock_in: a.clock_in,
                            clock_out: a.clock_out,
                            status: "Present",
                          });
                          alert("✓ Attendance updated");
                          loadAll();
                          loadSummary();
                        }}
                        style={{
                          padding: "6px 12px",
                          fontSize: "12px",
                          marginRight: 0,
                        }}
                      >
                        ✓ Mark Present
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="info-text">ℹ️ No attendance records yet.</div>
        )}
      </div>
    </div>
  );
}

export default AdminDashboard;
