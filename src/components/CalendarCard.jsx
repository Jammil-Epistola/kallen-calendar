import { useState } from "react"
import { MemberAvatars } from "./Avatars"
import { formatDisplayDate } from "../utils"

// ─── Calendar Icon SVG ────────────────────────────────────────────────────────
// Kept here since it's only used by CalendarCard within this file
function CalendarIcon({ size = 20, color = "white" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="3" y="5" width="18" height="16" rx="2.5" stroke={color} strokeWidth="1.8" />
      <path d="M3 10h18" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
      <path d="M8 3v4M16 3v4" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
      <rect x="7" y="13" width="3" height="3" rx="0.5" fill={color} />
      <rect x="11" y="13" width="3" height="3" rx="0.5" fill={color} />
    </svg>
  )
}

// ─── Calendar Card ────────────────────────────────────────────────────────────
function CalendarCard({ calendar, onClick }) {
  const [hovered, setHovered] = useState(false)

  return (
    <div
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        background: hovered ? "#FFD7B5" : "#FFEEDD",
        border: `1.5px solid ${hovered ? "#FF9248" : "#FFD7B5"}`,
        borderRadius: "18px",
        padding: "24px",
        cursor: "pointer",
        transition: "all 0.18s ease",
        transform: hovered ? "translateY(-3px)" : "none",
        boxShadow: hovered ? "0 8px 24px rgba(242,140,40,0.18)" : "none",
      }}
    >
      {/* Icon */}
      <div
        style={{
          width: "48px",
          height: "48px",
          background: "#FF9248",
          borderRadius: "13px",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          marginBottom: "16px",
        }}
      >
        <CalendarIcon size={24} color="white" />
      </div>

      {/* Name */}
      <p style={{ fontSize: "17px", fontWeight: "700", color: "#2D1A0E", margin: "0 0 4px" }}>
        {calendar.name}
      </p>

      {calendar.description && (
        <p style={{ fontSize: "13px", color: "#a0623a", margin: "0 0 16px", lineHeight: "1.4" }}>
          {calendar.description}
        </p>
      )}

      <div style={{ marginTop: calendar.description ? "0" : "16px" }}>
        <MemberAvatars count={calendar.memberCount || 1} />
      </div>

      {/* Last activity */}
      <div style={{ display: "flex", alignItems: "center", gap: "5px", marginTop: "12px" }}>
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none">
          <circle cx="12" cy="12" r="9" stroke="#c47a3a" strokeWidth="1.8" />
          <path d="M12 7v5l3 3" stroke="#c47a3a" strokeWidth="1.8" strokeLinecap="round" />
        </svg>

        <span style={{ fontSize: "12px", color: "#c47a3a" }}>
          {calendar.lastActivityDate
            ? formatDisplayDate(calendar.lastActivityDate)
            : calendar.lastActivity || "Just created"}
        </span>
      </div>

      {/* Role badge */}
      {calendar.role === "admin" && (
        <div
          style={{
            display: "inline-block",
            marginTop: "12px",
            padding: "3px 10px",
            background: "#F28C28",
            borderRadius: "999px",
            fontSize: "11px",
            fontWeight: "600",
            color: "white",
            letterSpacing: "0.4px",
          }}
        >
          Admin
        </div>
      )}
    </div>
  )
}

export default CalendarCard