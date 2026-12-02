import React, { useState, useEffect } from "react";
import axios from "axios";
import {
  CloudSun, MapPin, Search, Calendar, Trash2, Edit3,
  Download, Info, Wind, Droplets, Compass, Video, AlertCircle
} from "lucide-react";

const API_BASE = "http://127.0.0.1:8000/api";

// Helper to map WMO weather codes to readable labels & emojis
const getWeatherBadge = (code) => {
  if (code === 0) return { label: "Clear Sky", icon: "☀️" };
  if ([1, 2, 3].includes(code)) return { label: "Partly Cloudy", icon: "⛅" };
  if ([45, 48].includes(code)) return { label: "Foggy", icon: "🌫️" };
  if ([51, 53, 55, 61, 63, 65, 80, 81, 82].includes(code)) return { label: "Rain", icon: "🌧️" };
  if ([71, 73, 75, 77, 85, 86].includes(code)) return { label: "Snow", icon: "❄️" };
  if ([95, 96, 99].includes(code)) return { label: "Thunderstorm", icon: "⛈️" };
  return { label: "Cloudy", icon: "☁️" };
};

export default function App() {
  // Live Weather State
  const [searchQuery, setSearchQuery] = useState("Mumbai");
  const [liveData, setLiveData] = useState(null);
  const [liveError, setLiveError] = useState("");
  const [loadingLive, setLoadingLive] = useState(false);

  // CRUD State
  const [records, setRecords] = useState([]);
  const [crudLocation, setCrudLocation] = useState("Mumbai");
  const [startDate, setStartDate] = useState("2026-11-20");
  const [endDate, setEndDate] = useState("2026-11-25");
  const [crudError, setCrudError] = useState("");
  const [editingId, setEditingId] = useState(null);

  // Info Modal State
  const [showInfo, setShowInfo] = useState(false);

  useEffect(() => {
    fetchLiveWeather("Mumbai");
    fetchRecords();
  }, []);

  const fetchLiveWeather = async (loc) => {
    setLoadingLive(true);
    setLiveError("");
    try {
      const res = await axios.get(`${API_BASE}/live-weather`, { params: { location: loc } });
      setLiveData(res.data);
    } catch (err) {
      setLiveError(err.response?.data?.detail || "Could not fetch weather for this location.");
    } finally {
      setLoadingLive(false);
    }
  };

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      setLiveError("Geolocation is not supported by your browser.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = `${pos.coords.latitude.toFixed(4)},${pos.coords.longitude.toFixed(4)}`;
        setSearchQuery(coords);
        fetchLiveWeather(coords);
      },
      () => setLiveError("Location permission denied. Please enter a city or zip code manually.")
    );
  };

  const fetchRecords = async () => {
    try {
      const res = await axios.get(`${API_BASE}/records`);
      setRecords(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleSaveRecord = async (e) => {
    e.preventDefault();
    setCrudError("");
    try {
      if (editingId) {
        await axios.put(`${API_BASE}/records/${editingId}`, {
          location: crudLocation,
          start_date: startDate,
          end_date: endDate,
        });
        setEditingId(null);
      } else {
        await axios.post(`${API_BASE}/records`, {
          location: crudLocation,
          start_date: startDate,
          end_date: endDate,
        });
      }
      fetchRecords();
    } catch (err) {
      const detail = err.response?.data?.detail;
      setCrudError(Array.isArray(detail) ? detail[0].msg : detail || "Invalid input.");
    }
  };

  const handleEditClick = (rec) => {
    setEditingId(rec.id);
    setCrudLocation(rec.location_input);
    setStartDate(rec.start_date);
    setEndDate(rec.end_date);
  };

  const handleDeleteRecord = async (id) => {
    try {
      await axios.delete(`${API_BASE}/records/${id}`);
      fetchRecords();
    } catch (err) {
      setCrudError("Failed to delete record.");
    }
  };

  return (
    <div style={{ fontFamily: "system-ui, sans-serif", maxWidth: "1100px", margin: "0 auto", padding: "20px", color: "#1e293b" }}>
      {/* HEADER */}
      <header style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", borderBottom: "2px solid #e2e8f0", paddingBottom: "15px", marginBottom: "25px" }}>
        <div>
          <h1 style={{ margin: 0, display: "flex", alignItems: "center", gap: "10px", fontSize: "1.6rem", color: "#0f172a" }}>
            <CloudSun color="#2563eb" size={30} /> Global Weather & Forecast Hub
          </h1>
          <p style={{ margin: "4px 0 0", fontSize: "0.9rem", color: "#64748b" }}>
            Built by <strong>Anish Rajnarayan Agrahari</strong> | Fullstack AI Engineer Assessment
          </p>
        </div>
        <button
          onClick={() => setShowInfo(true)}
          style={{ display: "flex", alignItems: "center", gap: "6px", background: "#2563eb", color: "#fff", border: "none", padding: "10px 16px", borderRadius: "8px", cursor: "pointer", fontWeight: "600" }}
        >
          <Info size={18} /> About PM Accelerator
        </button>
      </header>

      {/* PM ACCELERATOR MODAL */}
      {showInfo && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 50, padding: "16px" }}>
          <div style={{ background: "#fff", maxWidth: "520px", padding: "24px", borderRadius: "12px", boxShadow: "0 10px 25px rgba(0,0,0,0.2)" }}>
            <h2 style={{ marginTop: 0 }}>Product Manager Accelerator (PM Accelerator)</h2>
            <p style={{ lineHeight: "1.6", color: "#334155" }}>
              The Product Manager Accelerator Program is designed to support PM professionals through every stage of their careers. From students looking for entry-level jobs to Directors looking to take on a leadership role, our program has helped over hundreds of students fulfill their career aspirations.
            </p>
            <p style={{ lineHeight: "1.6", color: "#334155" }}>
              Our Product Manager Accelerator community are ambitious and committed. Through our program they have learnt, honed and developed new PM and leadership skills, giving them a strong foundation for their future endeavors.
            </p>
            <button
              onClick={() => setShowInfo(false)}
              style={{ marginTop: "12px", background: "#0f172a", color: "#fff", border: "none", padding: "8px 18px", borderRadius: "6px", cursor: "pointer" }}
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* SECTION 1: LIVE WEATHER & 5-DAY FORECAST */}
      <section style={{ background: "#f8fafc", padding: "20px", borderRadius: "12px", border: "1px solid #e2e8f0", marginBottom: "30px" }}>
        <form
          onSubmit={(e) => { e.preventDefault(); fetchLiveWeather(searchQuery); }}
          style={{ display: "flex", flexWrap: "wrap", gap: "10px", marginBottom: "16px" }}
        >
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Enter City, Zip Code, Landmark, or lat,lon..."
            style={{ flex: 1, minWidth: "220px", padding: "10px 14px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "1rem" }}
          />
          <button type="submit" style={{ display: "flex", alignItems: "center", gap: "6px", background: "#0f172a", color: "#fff", border: "none", padding: "10px 18px", borderRadius: "8px", cursor: "pointer" }}>
            <Search size={18} /> Search
          </button>
          <button type="button" onClick={handleUseCurrentLocation} style={{ display: "flex", alignItems: "center", gap: "6px", background: "#e2e8f0", color: "#0f172a", border: "none", padding: "10px 16px", borderRadius: "8px", cursor: "pointer" }}>
            <Compass size={18} /> Use My Location
          </button>
        </form>

        {liveError && (
          <div style={{ background: "#fee2e2", color: "#b91c1c", padding: "10px 14px", borderRadius: "8px", display: "flex", alignItems: "center", gap: "8px", marginBottom: "15px" }}>
            <AlertCircle size={18} /> {liveError}
          </div>
        )}

        {loadingLive && <p>Fetching live weather data...</p>}

        {liveData && !loadingLive && (
          <div>
            <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", background: "#fff", padding: "20px", borderRadius: "10px", border: "1px solid #e2e8f0", marginBottom: "20px" }}>
              <div>
                <h2 style={{ margin: "0 0 6px", display: "flex", alignItems: "center", gap: "8px" }}>
                  <MapPin color="#2563eb" size={22} /> {liveData.location.name}
                </h2>
                <div style={{ fontSize: "2.4rem", fontWeight: "bold", color: "#0f172a" }}>
                  {getWeatherBadge(liveData.weather.current.weather_code).icon} {liveData.weather.current.temperature_2m}°C
                </div>
                <p style={{ margin: "4px 0 0", color: "#475569" }}>
                  {getWeatherBadge(liveData.weather.current.weather_code).label} |{" "}
                  <Droplets size={14} style={{ verticalAlign: "middle" }} /> Humidity: {liveData.weather.current.relative_humidity_2m}% |{" "}
                  <Wind size={14} style={{ verticalAlign: "middle" }} /> Wind: {liveData.weather.current.wind_speed_10m} km/h
                </p>
              </div>

              {/* BONUS API ENRICHMENT: Embedded Map + YouTube Link */}
              <div style={{ display: "flex", flexDirection: "column", gap: "8px", marginTop: "10px" }}>
                <iframe
                  title="Location Map"
                  width="260"
                  height="130"
                  style={{ border: "1px solid #cbd5e1", borderRadius: "8px" }}
                  src={`https://www.openstreetmap.org/export/embed.html?bbox=${liveData.location.lon - 0.1},${liveData.location.lat - 0.1},${liveData.location.lon + 0.1},${liveData.location.lat + 0.1}&layer=mapnik&marker=${liveData.location.lat},${liveData.location.lon}`}
                />
                <a
                  href={`https://www.youtube.com/results?search_query=${encodeURIComponent(liveData.location.name + " travel weather guide")}`}
                  target="_blank"
                  rel="noreferrer"
                  style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", gap: "6px", background: "#dc2626", color: "#fff", textDecoration: "none", padding: "6px 12px", borderRadius: "6px", fontSize: "0.85rem", fontWeight: "600" }}
                >
                  <Video size={16} /> Explore YouTube Videos
                </a>
              </div>
            </div>

            {/* 5-DAY FORECAST GRID */}
            <h3 style={{ margin: "0 0 12px" }}>5-Day Forecast</h3>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: "12px" }}>
              {liveData.weather.daily.time.map((day, idx) => {
                const badge = getWeatherBadge(liveData.weather.daily.weather_code[idx]);
                return (
                  <div key={day} style={{ background: "#fff", padding: "14px", borderRadius: "10px", border: "1px solid #e2e8f0", textAlign: "center" }}>
                    <div style={{ fontWeight: "600", marginBottom: "6px" }}>{day}</div>
                    <div style={{ fontSize: "1.8rem", margin: "4px 0" }}>{badge.icon}</div>
                    <div style={{ fontSize: "0.85rem", color: "#64748b", marginBottom: "6px" }}>{badge.label}</div>
                    <div style={{ fontWeight: "bold" }}>
                      {liveData.weather.daily.temperature_2m_max[idx]}° /{" "}
                      <span style={{ color: "#64748b" }}>{liveData.weather.daily.temperature_2m_min[idx]}°C</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* SECTION 2: BACKEND DATABASE CRUD & DATA EXPORT */}
      <section style={{ background: "#fff", padding: "20px", borderRadius: "12px", border: "1px solid #e2e8f0" }}>
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
          <h2 style={{ margin: 0, display: "flex", alignItems: "center", gap: "8px" }}>
            <Calendar color="#2563eb" size={22} /> Weather History Database (CRUD & Export)
          </h2>
          <div style={{ display: "flex", gap: "8px", marginTop: "8px" }}>
            {["csv", "json", "md"].map((fmt) => (
              <a
                key={fmt}
                href={`${API_BASE}/export/${fmt}`}
                style={{ display: "inline-flex", alignItems: "center", gap: "4px", background: "#f1f5f9", color: "#0f172a", textDecoration: "none", padding: "6px 12px", borderRadius: "6px", fontSize: "0.85rem", fontWeight: "600", border: "1px solid #cbd5e1" }}
              >
                <Download size={14} /> Export {fmt.toUpperCase()}
              </a>
            ))}
          </div>
        </div>

        {/* CREATE / UPDATE FORM */}
        <form onSubmit={handleSaveRecord} style={{ display: "flex", flexWrap: "wrap", gap: "10px", marginBottom: "16px", background: "#f8fafc", padding: "14px", borderRadius: "8px" }}>
          <input
            type="text"
            value={crudLocation}
            onChange={(e) => setCrudLocation(e.target.value)}
            placeholder="Location (e.g. London, 400001)"
            required
            style={{ flex: 1, minWidth: "180px", padding: "8px 12px", borderRadius: "6px", border: "1px solid #cbd5e1" }}
          />
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            required
            style={{ padding: "8px 12px", borderRadius: "6px", border: "1px solid #cbd5e1" }}
          />
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            required
            style={{ padding: "8px 12px", borderRadius: "6px", border: "1px solid #cbd5e1" }}
          />
          <button type="submit" style={{ background: editingId ? "#d97706" : "#2563eb", color: "#fff", border: "none", padding: "8px 16px", borderRadius: "6px", cursor: "pointer", fontWeight: "600" }}>
            {editingId ? "Update Record" : "Fetch & Save to DB"}
          </button>
          {editingId && (
            <button type="button" onClick={() => setEditingId(null)} style={{ background: "#94a3b8", color: "#fff", border: "none", padding: "8px 12px", borderRadius: "6px", cursor: "pointer" }}>
              Cancel
            </button>
          )}
        </form>

        {crudError && (
          <div style={{ background: "#fee2e2", color: "#b91c1c", padding: "10px", borderRadius: "6px", marginBottom: "12px" }}>
            {crudError}
          </div>
        )}

        {/* READ TABLE */}
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
            <thead>
              <tr style={{ borderBottom: "2px solid #e2e8f0", color: "#475569", fontSize: "0.9rem" }}>
                <th style={{ padding: "10px" }}>ID</th>
                <th style={{ padding: "10px" }}>Resolved Location</th>
                <th style={{ padding: "10px" }}>Date Range</th>
                <th style={{ padding: "10px" }}>Avg Max / Min</th>
                <th style={{ padding: "10px" }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {records.length === 0 ? (
                <tr><td colSpan="5" style={{ padding: "16px", textAlign: "center", color: "#64748b" }}>No records in database yet. Save one above!</td></tr>
              ) : (
                records.map((r) => (
                  <tr key={r.id} style={{ borderBottom: "1px solid #e2e8f0" }}>
                    <td style={{ padding: "10px" }}>#{r.id}</td>
                    <td style={{ padding: "10px", fontWeight: "500" }}>{r.resolved_name}</td>
                    <td style={{ padding: "10px" }}>{r.start_date} → {r.end_date}</td>
                    <td style={{ padding: "10px" }}>{r.avg_temp_max}°C / {r.avg_temp_min}°C</td>
                    <td style={{ padding: "10px", display: "flex", gap: "8px" }}>
                      <button onClick={() => handleEditClick(r)} title="Edit" style={{ background: "#fef3c7", color: "#b45309", border: "none", padding: "6px 10px", borderRadius: "6px", cursor: "pointer" }}>
                        <Edit3 size={15} />
                      </button>
                      <button onClick={() => handleDeleteRecord(r.id)} title="Delete" style={{ background: "#fee2e2", color: "#b91c1c", border: "none", padding: "6px 10px", borderRadius: "6px", cursor: "pointer" }}>
                        <Trash2 size={15} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}