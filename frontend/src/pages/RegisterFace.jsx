import React, { useRef, useState, useEffect } from "react";
import Webcam from "react-webcam";
import { useNavigate } from "react-router-dom";
import api from "../api/endpoint";
import "./Auth.css";

export default function RegisterFace() {
  const webcamRef = useRef(null);
  const navigate = useNavigate();
  const [captured, setCaptured] = useState(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [cameraError, setCameraError] = useState("");

  // Request camera permission on mount
  useEffect(() => {
    navigator.mediaDevices
      .getUserMedia({ video: true })
      .then(() => setCameraError(""))
      .catch((err) => {
        setCameraError(
          `❌ Camera access denied. Please allow camera permission. Error: ${err.message}`,
        );
      });
  }, []);

  const capture = async () => {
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
      setCaptured(imageSrc);
      setCameraError("");
      setMessage("✓ Face captured. Click 'Save Face' to register.");
    } catch (err) {
      setCameraError(`❌ Camera error: ${err.message}`);
    }
  };

  const saveFace = async () => {
    if (!captured) return;

    setLoading(true);
    const username = localStorage.getItem("username");

    try {
      const res = await api.post("register-face/", {
        username,
        image: captured,
      });
      setMessage("✓ " + res.data.message);
      setTimeout(() => navigate("/dashboard"), 2000);
    } catch (err) {
      setMessage("✗ Error: " + err.response?.data?.error);
    } finally {
      setLoading(false);
    }
  };

  const retake = () => {
    setCaptured(null);
    setMessage("");
  };

  return (
    <div className="page-container" style={{ minHeight: "100vh" }}>
      <div className="card" style={{ maxWidth: "600px" }}>
        <h2>📸 Register Your Face</h2>
        <p style={{ color: "#666", marginBottom: "20px" }}>
          Take a clear photo of your face for biometric verification during
          clock-in.
        </p>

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

        {!captured ? (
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
                width={500}
                height={375}
                style={{ width: "100%", display: "block" }}
              />
            </div>
            <button
              onClick={capture}
              style={{
                width: "100%",
                padding: "12px",
                background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
                color: "white",
                border: "none",
                borderRadius: "8px",
                cursor: "pointer",
                fontSize: "16px",
                fontWeight: "600",
                transition: "all 0.3s ease",
                marginBottom: "10px",
              }}
            >
              📷 Capture Face
            </button>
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
                src={captured}
                alt="Captured"
                style={{ width: "100%", borderRadius: "12px" }}
              />
            </div>
            <div style={{ display: "flex", gap: "10px" }}>
              <button
                onClick={saveFace}
                disabled={loading}
                style={{
                  flex: 1,
                  padding: "12px",
                  background: loading
                    ? "#ccc"
                    : "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
                  color: "white",
                  border: "none",
                  borderRadius: "8px",
                  cursor: loading ? "default" : "pointer",
                  fontWeight: "600",
                  transition: "all 0.3s ease",
                  marginRight: 0,
                }}
              >
                {loading ? "⏳ Saving..." : "✓ Save Face"}
              </button>
              <button
                onClick={retake}
                style={{
                  flex: 1,
                  padding: "12px",
                  background: "#ff6b6b",
                  color: "white",
                  border: "none",
                  borderRadius: "8px",
                  cursor: "pointer",
                  fontWeight: "600",
                  transition: "all 0.3s ease",
                  marginRight: 0,
                }}
              >
                🔄 Retake
              </button>
            </div>
          </>
        )}

        {message && (
          <div
            style={{
              marginTop: "20px",
              padding: "12px",
              borderRadius: "8px",
              textAlign: "center",
              color: message.startsWith("✗") ? "#dc3545" : "#28a745",
              background: message.startsWith("✗") ? "#f8d7da" : "#d4edda",
              borderLeft: `4px solid ${message.startsWith("✗") ? "#dc3545" : "#28a745"}`,
              fontWeight: 600,
            }}
          >
            {message}
          </div>
        )}
      </div>
    </div>
  );
}
