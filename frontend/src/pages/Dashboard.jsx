import { useLocation, useNavigate } from "react-router-dom";
import { useState, useEffect, useRef } from "react";
import Webcam from "react-webcam";
import api from "../api/endpoint";
import "./Auth.css";

function Dashboard() {
  const location = useLocation();
  const navigate = useNavigate();
  const username = location.state?.username || localStorage.getItem("username");
  const webcamRef = useRef(null);

  // Redirect to login if no username
  useEffect(() => {
    if (!username) {
      navigate("/");
    }
  }, [username, navigate]);

  const [clockIn, setClockIn] = useState("");
  const [clockOut, setClockOut] = useState("");
  const [currentTime, setCurrentTime] = useState("");
  const [insideOffice, setInsideOffice] = useState(true);
  const [violations, setViolations] = useState(0);
  const [status, setStatus] = useState("Present");
  const [monthly, setMonthly] = useState([]);
  const [showFaceVerify, setShowFaceVerify] = useState(false);
  const [faceCapture, setFaceCapture] = useState(null);
  const [faceVerifying, setFaceVerifying] = useState(false);
  const [cameraError, setCameraError] = useState("");

  // Define load function for fetching attendance data
  const load = async () => {
    try {
      const res = await api.get(`attendance/${username}/`);
      setClockIn(res.data.clock_in);
      setClockOut(res.data.clock_out);
      setStatus(res.data.status);
    } catch (err) {
      console.error("Error loading attendance:", err);
    }
  };

  // Load data on mount
  useEffect(() => {
    if (username) {
      load();
      loadMonthly();
    }
  }, [username]);

  // LIVE CLOCK
  useEffect(() => {
    setInterval(() => {
      setCurrentTime(new Date().toLocaleTimeString());
    }, 1000);
  }, []);

  // CONTINUOUS TRACKING
  useEffect(() => {
    const track = async () => {
      navigator.geolocation.getCurrentPosition(async (pos) => {
        const res = await api.post("log-location/", {
          username,
          lat: pos.coords.latitude,
          lon: pos.coords.longitude,
        });

        setInsideOffice(res.data.inside);
        setViolations(res.data.violations);
        setStatus(res.data.status);
      });
    };

    const interval = setInterval(track, 30000);
    return () => clearInterval(interval);
  }, [username]);

  useEffect(() => {
    if (!username) return;
    load();
    loadMonthly();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [username]);

  // GET LOCATION
  const getLocation = () => {
    return new Promise((resolve, reject) => {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          resolve({
            lat: pos.coords.latitude,
            lon: pos.coords.longitude,
          });
        },
        (err) => reject(err),
      );
    });
  };

  const captureFace = () => {
    try {
      if (!webcamRef.current) {
        setCameraError("❌ Camera not ready. Please wait...");
        return;
      }
      const imageSrc = webcamRef.current.getScreenshot();
      if (!imageSrc) {
        setCameraError("❌ Failed to capture. Ensure camera has permission.");
        return;
      }
      setFaceCapture(imageSrc);
      setCameraError("");
    } catch (err) {
      setCameraError(`❌ Camera error: ${err.message}`);
    }
  };

  const verifyAndClockIn = async () => {
    if (!faceCapture) {
      alert("Please capture your face first");
      return;
    }

    setFaceVerifying(true);
    try {
      // Verify face
      const verifyRes = await api.post("verify-face/", {
        username,
        image: faceCapture,
      });

      if (!verifyRes.data.match) {
        alert("Face verification failed. Please try again.");
        setFaceVerifying(false);
        return;
      }

      // Face verified, proceed with clock-in
      const loc = await getLocation();
      await api.post("clock-in/", {
        username,
        lat: loc.lat,
        lon: loc.lon,
      });

      alert("Clock In successful!");
      setShowFaceVerify(false);
      setFaceCapture(null);
      load();
    } catch (err) {
      alert(err.response?.data?.error || "Error during clock-in");
    } finally {
      setFaceVerifying(false);
    }
  };

  const clockInFunc = async () => {
    try {
      // Request camera permission
      await navigator.mediaDevices.getUserMedia({ video: true });
      setCameraError("");
      setShowFaceVerify(true);
    } catch (err) {
      setCameraError(
        `❌ Camera access denied. Please allow camera permission in your browser settings. Error: ${err.message}`,
      );
    }
  };

  const clockOutFunc = async () => {
    try {
      const loc = await getLocation();
      await api.post("clock-out/", {
        username,
        lat: loc.lat,
        lon: loc.lon,
      });
      load();
    } catch (err) {
      alert(err.response.data.error);
    }
  };

  const loadMonthly = async (year, month) => {
    try {
      const now = new Date();
      const y = year || now.getFullYear();
      const m = month || now.getMonth() + 1;
      const res = await api.get(`monthly/${username}/${y}/${m}/`);
      setMonthly(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const downloadExcel = (year, month) => {
    const now = new Date();
    const y = year || now.getFullYear();
    const m = month || now.getMonth() + 1;
    window.open(`http://127.0.0.1:8000/api/export/${username}/${y}/${m}/`);
  };

  const logout = () => {
    navigate("/login");
  };

  const getStatusColor = (status) => {
    switch (status) {
      case "Present":
        return "#28a745";
      case "Half Day":
        return "#ffc107";
      case "Absent":
        return "#dc3545";
      default:
        return "#6c757d";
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
        <div>
          <h2>
            Welcome, <span>{username}</span>
          </h2>
          <h4>⏰ {currentTime}</h4>
        </div>
        <button
          onClick={logout}
          style={{
            padding: "10px 20px",
            background: "#dc3545",
            marginRight: 0,
          }}
        >
          🚪 Logout
        </button>
      </div>

      {!insideOffice && (
        <div className="warning-text">
          ⚠️ You are outside the office! Location verification required for
          clock-in.
        </div>
      )}

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
          gap: "15px",
          marginBottom: "30px",
        }}
      >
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
            Violations
          </p>
          <h2 style={{ color: "#667eea", margin: "10px 0 0" }}>{violations}</h2>
        </div>

        <div
          style={{
            background: "white",
            padding: "20px",
            borderRadius: "12px",
            boxShadow: "0 4px 15px rgba(0, 0, 0, 0.08)",
            textAlign: "center",
            borderTop: `4px solid ${getStatusColor(status)}`,
          }}
        >
          <p style={{ color: "#999", fontSize: "12px", margin: 0 }}>Status</p>
          <div
            className={`status-badge status-${status.toLowerCase().replace(" ", "-")}`}
            style={{
              marginTop: "10px",
              display: "inline-block",
            }}
          >
            {status}
          </div>
        </div>

        <div
          style={{
            background: "white",
            padding: "20px",
            borderRadius: "12px",
            boxShadow: "0 4px 15px rgba(0, 0, 0, 0.08)",
            textAlign: "center",
            borderTop: `4px solid ${insideOffice ? "#28a745" : "#dc3545"}`,
          }}
        >
          <p style={{ color: "#999", fontSize: "12px", margin: 0 }}>Location</p>
          <h2
            style={{
              color: insideOffice ? "#28a745" : "#dc3545",
              margin: "10px 0 0",
            }}
          >
            {insideOffice ? "✓ Inside" : "✗ Outside"}
          </h2>
        </div>
      </div>

      {showFaceVerify ? (
        <div
          style={{
            background: "white",
            padding: "25px",
            borderRadius: "12px",
            marginBottom: "30px",
            boxShadow: "0 4px 15px rgba(0, 0, 0, 0.08)",
            border: "2px solid #667eea",
          }}
        >
          <h3 style={{ marginBottom: "20px", color: "#333" }}>
            📸 Face Verification
          </h3>
          {cameraError && (
            <div
              style={{
                background: "#f8d7da",
                color: "#721c24",
                padding: "12px",
                borderRadius: "8px",
                marginBottom: "15px",
                border: "1px solid #f5c6cb",
              }}
            >
              {cameraError}
            </div>
          )}
          {!faceCapture ? (
            <>
              <div
                style={{
                  borderRadius: "12px",
                  overflow: "hidden",
                  marginBottom: "20px",
                  boxShadow: "0 4px 15px rgba(0, 0, 0, 0.1)",
                }}
              >
                <Webcam
                  ref={webcamRef}
                  screenshotFormat="image/png"
                  width={400}
                  height={300}
                  style={{ width: "100%", display: "block" }}
                />
              </div>
              <div style={{ display: "flex", gap: "10px" }}>
                <button
                  onClick={captureFace}
                  style={{
                    flex: 1,
                    padding: "12px",
                    background:
                      "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
                    marginRight: 0,
                  }}
                >
                  📷 Capture Face
                </button>
                <button
                  onClick={() => setShowFaceVerify(false)}
                  style={{
                    flex: 1,
                    padding: "12px",
                    background: "#dc3545",
                    marginRight: 0,
                  }}
                >
                  ❌ Cancel
                </button>
              </div>
            </>
          ) : (
            <>
              <div
                style={{
                  borderRadius: "12px",
                  overflow: "hidden",
                  marginBottom: "20px",
                  boxShadow: "0 4px 15px rgba(0, 0, 0, 0.1)",
                }}
              >
                <img
                  src={faceCapture}
                  alt="Captured"
                  style={{
                    width: "100%",
                    borderRadius: "12px",
                  }}
                />
              </div>
              <div style={{ display: "flex", gap: "10px" }}>
                <button
                  onClick={verifyAndClockIn}
                  disabled={faceVerifying}
                  style={{
                    flex: 1.5,
                    padding: "12px",
                    background: faceVerifying
                      ? "#ccc"
                      : "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
                    marginRight: 0,
                    cursor: faceVerifying ? "default" : "pointer",
                  }}
                >
                  {faceVerifying ? "⏳ Verifying..." : "✓ Verify & Clock In"}
                </button>
                <button
                  onClick={() => setFaceCapture(null)}
                  style={{
                    flex: 1,
                    padding: "12px",
                    background: "#ff9800",
                    marginRight: 0,
                  }}
                >
                  🔄 Retake
                </button>
              </div>
            </>
          )}
        </div>
      ) : (
        <div
          style={{
            display: "flex",
            gap: "10px",
            marginBottom: "30px",
          }}
        >
          <button
            onClick={clockInFunc}
            disabled={!insideOffice}
            style={{
              flex: 1,
              padding: "12px",
              background: insideOffice
                ? "linear-gradient(135deg, #28a745 0%, #20c997 100%)"
                : "#ccc",
              marginRight: 0,
              cursor: insideOffice ? "pointer" : "not-allowed",
            }}
          >
            ✓ Clock In
          </button>
          <button
            onClick={clockOutFunc}
            style={{
              flex: 1,
              padding: "12px",
              background: "linear-gradient(135deg, #ffc107 0%, #ff9800 100%)",
              marginRight: 0,
            }}
          >
            ✗ Clock Out
          </button>
        </div>
      )}

      <div className="attendance-box">
        <h3>📋 Today's Attendance</h3>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: "15px",
            marginTop: "15px",
          }}
        >
          <div>
            <p style={{ color: "#999", fontSize: "12px", marginBottom: "5px" }}>
              Clock In
            </p>
            <p style={{ fontSize: "18px", fontWeight: 600, color: "#333" }}>
              {clockIn || "—"}
            </p>
          </div>
          <div>
            <p style={{ color: "#999", fontSize: "12px", marginBottom: "5px" }}>
              Clock Out
            </p>
            <p style={{ fontSize: "18px", fontWeight: 600, color: "#333" }}>
              {clockOut || "—"}
            </p>
          </div>
        </div>
      </div>

      <div style={{ marginTop: "30px" }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: "20px",
          }}
        >
          <h3 style={{ margin: 0 }}>📅 Monthly Attendance</h3>
          <button
            onClick={() => downloadExcel()}
            style={{
              padding: "10px 20px",
              background: "#17a2b8",
              marginRight: 0,
            }}
          >
            📥 Download Excel
          </button>
        </div>

        {monthly.length > 0 ? (
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Clock In</th>
                <th>Clock Out</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {monthly.map((m, i) => (
                <tr key={i}>
                  <td>{m.date}</td>
                  <td>{m.clock_in || "—"}</td>
                  <td>{m.clock_out || "—"}</td>
                  <td>
                    <span
                      className={`status-badge status-${m.status.toLowerCase().replace(" ", "-")}`}
                    >
                      {m.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div className="info-text">ℹ️ No attendance records yet.</div>
        )}
      </div>
    </div>
  );
}

export default Dashboard;
