import { useState } from "react"
import { useAuth } from "../context/AuthContext"
import { useCalendar } from "../context/CalendarContext"
import { createCalendar, requestToJoin, getUserCalendars } from "../firebase/firestore"
import { useNavigate } from "react-router-dom"

// ─── SVG Axolotl Mascot ──────────────────────────────────────────
function AxolotlMascot() {
  return (
    <svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" style={{ width: "100%", height: "100%" }}>
      {/* Gill stalks left */}
      <ellipse cx="52" cy="72" rx="7" ry="22" fill="#FFB38A" transform="rotate(-20 52 72)" />
      <ellipse cx="38" cy="65" rx="6" ry="18" fill="#FFB38A" transform="rotate(-35 38 65)" />
      <ellipse cx="67" cy="60" rx="5" ry="15" fill="#FFB38A" transform="rotate(-5 67 60)" />
      {/* Gill stalks right */}
      <ellipse cx="148" cy="72" rx="7" ry="22" fill="#FFB38A" transform="rotate(20 148 72)" />
      <ellipse cx="162" cy="65" rx="6" ry="18" fill="#FFB38A" transform="rotate(35 162 65)" />
      <ellipse cx="133" cy="60" rx="5" ry="15" fill="#FFB38A" transform="rotate(5 133 60)" />

      {/* Gill feather tips left */}
      <circle cx="46" cy="51" r="5" fill="#FF9248" />
      <circle cx="31" cy="49" r="4" fill="#FF9248" />
      <circle cx="64" cy="46" r="4" fill="#FF9248" />
      {/* Gill feather tips right */}
      <circle cx="154" cy="51" r="5" fill="#FF9248" />
      <circle cx="169" cy="49" r="4" fill="#FF9248" />
      <circle cx="136" cy="46" r="4" fill="#FF9248" />

      {/* Body */}
      <ellipse cx="100" cy="128" rx="52" ry="48" fill="#FF9248" />

      {/* Head */}
      <ellipse cx="100" cy="95" rx="46" ry="42" fill="#FF9248" />

      {/* Cheek blush */}
      <ellipse cx="72" cy="108" rx="12" ry="8" fill="#FFB38A" opacity="0.6" />
      <ellipse cx="128" cy="108" rx="12" ry="8" fill="#FFB38A" opacity="0.6" />

      {/* Eyes white */}
      <circle cx="84" cy="90" r="11" fill="white" />
      <circle cx="116" cy="90" r="11" fill="white" />
      {/* Pupils */}
      <circle cx="86" cy="91" r="6" fill="#3D2B1F" />
      <circle cx="118" cy="91" r="6" fill="#3D2B1F" />
      {/* Eye shine */}
      <circle cx="89" cy="88" r="2.5" fill="white" />
      <circle cx="121" cy="88" r="2.5" fill="white" />

      {/* Smile */}
      <path d="M 88 108 Q 100 118 112 108" stroke="#3D2B1F" strokeWidth="2.5" fill="none" strokeLinecap="round" />

      {/* Front legs */}
      <ellipse cx="62" cy="162" rx="14" ry="10" fill="#FF9248" transform="rotate(-30 62 162)" />
      <ellipse cx="138" cy="162" rx="14" ry="10" fill="#FF9248" transform="rotate(30 138 162)" />

      {/* Tiny toes left */}
      <circle cx="51" cy="170" r="5" fill="#FFB38A" />
      <circle cx="59" cy="174" r="5" fill="#FFB38A" />
      <circle cx="68" cy="172" r="5" fill="#FFB38A" />
      {/* Tiny toes right */}
      <circle cx="149" cy="170" r="5" fill="#FFB38A" />
      <circle cx="141" cy="174" r="5" fill="#FFB38A" />
      <circle cx="132" cy="172" r="5" fill="#FFB38A" />

      {/* Tail hint */}
      <ellipse cx="100" cy="174" rx="18" ry="8" fill="#F28C28" />
    </svg>
  )
}

// ─── Calendar Icon SVG ────────────────────────────────────────────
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

// ─── Member Avatars ───────────────────────────────────────────────
function MemberAvatars({ count }) {
  const shown = Math.min(count, 4)
  const colors = ["#FF9248", "#FFB38A", "#F28C28", "#FFD7B5"]
  return (
    <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
      <div style={{ display: "flex" }}>
        {Array.from({ length: shown }).map((_, i) => (
          <div
            key={i}
            style={{
              width: "26px",
              height: "26px",
              borderRadius: "50%",
              background: colors[i],
              border: "2px solid #FFF5EC",
              marginLeft: i === 0 ? 0 : "-8px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
              <circle cx="12" cy="8" r="4" fill="white" opacity="0.9" />
              <path d="M4 20c0-4 3.6-7 8-7s8 3 8 7" fill="white" opacity="0.9" />
            </svg>
          </div>
        ))}
      </div>
      <span style={{ fontSize: "13px", color: "#b36a2a", marginLeft: "4px" }}>{count} members</span>
    </div>
  )
}

// ─── Calendar Card ────────────────────────────────────────────────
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
          {calendar.lastActivity || "Just created"}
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

// ─── Modal Overlay ────────────────────────────────────────────────
function Modal({ onClose, children }) {
  return (
    <div
      onClick={onClose}
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(45, 26, 14, 0.35)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 100,
        backdropFilter: "blur(3px)",
      }}
    >
      <div onClick={e => e.stopPropagation()}>{children}</div>
    </div>
  )
}

// ─── Input Field ──────────────────────────────────────────────────
function Field({ label, ...props }) {
  return (
    <div style={{ marginBottom: "14px" }}>
      <label style={{ display: "block", fontSize: "13px", fontWeight: "600", color: "#8a4a1a", marginBottom: "6px" }}>
        {label}
      </label>
      <input
        {...props}
        style={{
          width: "100%",
          padding: "10px 14px",
          borderRadius: "10px",
          border: "1.5px solid #FFD7B5",
          background: "#FFF9F4",
          fontSize: "14px",
          color: "#2D1A0E",
          outline: "none",
          transition: "border-color 0.15s",
          boxSizing: "border-box",
        }}
        onFocus={e => (e.target.style.borderColor = "#FF9248")}
        onBlur={e => (e.target.style.borderColor = "#FFD7B5")}
      />
    </div>
  )
}

// ─── Main Component ───────────────────────────────────────────────
function Kallen() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const [modal, setModal] = useState(null) // "create" | "join" | null
  const [calendarName, setCalendarName] = useState("")
  const [description, setDescription] = useState("")
  const [inviteCode, setInviteCode] = useState("")
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)

  const { calendars, setActiveCalendar, setRole } = useCalendar()

  const initials = user?.displayName
    ? user.displayName.split(" ").map(n => n[0]).join("").slice(0, 2).toUpperCase()
    : "?"

  function closeModal() {
    setModal(null)
    setCalendarName("")
    setDescription("")
    setInviteCode("")
    setError("")
  }

  async function handleCreate() {
    if (!calendarName.trim()) return setError("Calendar name is required.")
    setLoading(true)
    try {
      const calendarId = await createCalendar(user, calendarName, description)
      const userCalendars = await getUserCalendars(user.uid)
      const newCalendar = userCalendars.find(c => c.id === calendarId)
      setActiveCalendar(newCalendar)
      setRole("admin")
      navigate("/calendar")
    } catch (err) {
      setError(err.message)
    }
    setLoading(false)
  }

  async function handleJoin() {
    if (!inviteCode.trim()) return setError("Invite code is required.")
    setLoading(true)
    try {
      await requestToJoin(user, inviteCode.toUpperCase())

      // Show success message instead of navigating
      setError("Your request has been sent. Please wait for approval.")
      setInviteCode("")
    } catch (err) {
      setError(err.message)
    }
    setLoading(false)
  }

  const isEmpty = calendars.length === 0

  return (
    <div style={{ minHeight: "100vh", background: "#F9F6EE", fontFamily: "'Nunito', 'Segoe UI', sans-serif" }}>

      {/* ── Navbar ── */}
      <nav style={{
        background: "#FFD7B5",
        padding: "0 32px",
        height: "64px",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        borderBottom: "1px solid #FFB38A",
      }}>
        {/* Logo */}
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <div style={{
            width: "36px", height: "36px", background: "#FF9248",
            borderRadius: "10px", display: "flex", alignItems: "center", justifyContent: "center",
          }}>
            <CalendarIcon size={20} color="white" />
          </div>
          <span style={{ fontSize: "20px", fontWeight: "800", color: "#2D1A0E", letterSpacing: "-0.3px" }}>
            Kallen
          </span>
        </div>

        {/* User + Logout */}
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <div style={{
            display: "flex", alignItems: "center", gap: "10px",
            background: "white", borderRadius: "999px",
            padding: "6px 14px 6px 6px",
            border: "1px solid #FFB38A",
          }}>
            <div style={{
              width: "30px", height: "30px", borderRadius: "50%",
              background: "#FF9248", display: "flex", alignItems: "center",
              justifyContent: "center", fontSize: "12px", fontWeight: "700", color: "white",
            }}>
              {initials}
            </div>
            <span style={{ fontSize: "14px", fontWeight: "600", color: "#2D1A0E" }}>
              {user?.displayName || "User"}
            </span>
          </div>

          <button
            onClick={logout}
            title="Sign out"
            style={{
              background: "none", border: "none", cursor: "pointer",
              padding: "6px", borderRadius: "8px", color: "#a0623a",
              display: "flex", alignItems: "center",
            }}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              <polyline points="16 17 21 12 16 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              <line x1="21" y1="12" x2="9" y2="12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </button>
        </div>
      </nav>

      {/* ── Body ── */}
      <main style={{ padding: "48px 40px", maxWidth: "1100px", margin: "0 auto" }}>

        {/* ── EMPTY STATE ── */}
        {isEmpty && (
          <div style={{
            display: "flex", flexDirection: "column",
            alignItems: "center", justifyContent: "center",
            minHeight: "calc(100vh - 160px)", textAlign: "center",
          }}>
            {/* Axolotl card */}
            <div style={{
              width: "220px", height: "220px",
              background: "#FFD7B5",
              borderRadius: "32px",
              display: "flex", alignItems: "center", justifyContent: "center",
              marginBottom: "8px",
              position: "relative",
            }}>
              <div style={{ width: "180px", height: "180px" }}>
                <AxolotlMascot />
              </div>
              {/* Calendar badge */}
              <div style={{
                position: "absolute", bottom: "12px", right: "-12px",
                width: "52px", height: "52px",
                background: "#F28C28", borderRadius: "14px",
                display: "flex", alignItems: "center", justifyContent: "center",
                boxShadow: "0 4px 12px rgba(242,140,40,0.4)",
              }}>
                <CalendarIcon size={26} color="white" />
              </div>
            </div>

            <h1 style={{ fontSize: "28px", fontWeight: "800", color: "#2D1A0E", margin: "24px 0 8px", letterSpacing: "-0.5px" }}>
              Welcome to Your Calendar Hub
            </h1>
            <p style={{ fontSize: "15px", color: "#a0623a", margin: "0 0 36px", maxWidth: "380px", lineHeight: "1.6" }}>
              Get started by creating your first team calendar or join an existing one with an invite link.
            </p>

            <div style={{ display: "flex", gap: "14px", flexWrap: "wrap", justifyContent: "center" }}>
              <button
                onClick={() => setModal("create")}
                style={{
                  display: "flex", alignItems: "center", gap: "8px",
                  background: "#F28C28", color: "white",
                  border: "none", borderRadius: "14px",
                  padding: "14px 28px", fontSize: "15px", fontWeight: "700",
                  cursor: "pointer", transition: "all 0.15s",
                  boxShadow: "0 4px 16px rgba(242,140,40,0.35)",
                }}
                onMouseEnter={e => { e.currentTarget.style.background = "#FF9248"; e.currentTarget.style.transform = "translateY(-2px)" }}
                onMouseLeave={e => { e.currentTarget.style.background = "#F28C28"; e.currentTarget.style.transform = "none" }}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                  <line x1="12" y1="5" x2="12" y2="19" stroke="white" strokeWidth="2.5" strokeLinecap="round" />
                  <line x1="5" y1="12" x2="19" y2="12" stroke="white" strokeWidth="2.5" strokeLinecap="round" />
                </svg>
                Create Team Calendar
              </button>

              <button
                onClick={() => setModal("join")}
                style={{
                  display: "flex", alignItems: "center", gap: "8px",
                  background: "transparent", color: "#F28C28",
                  border: "2px solid #FF9248", borderRadius: "14px",
                  padding: "14px 28px", fontSize: "15px", fontWeight: "700",
                  cursor: "pointer", transition: "all 0.15s",
                }}
                onMouseEnter={e => { e.currentTarget.style.background = "#FFF0E0"; e.currentTarget.style.transform = "translateY(-2px)" }}
                onMouseLeave={e => { e.currentTarget.style.background = "transparent"; e.currentTarget.style.transform = "none" }}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                  <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" stroke="#F28C28" strokeWidth="2" strokeLinecap="round" />
                  <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" stroke="#F28C28" strokeWidth="2" strokeLinecap="round" />
                </svg>
                Join with Invite Link
              </button>
            </div>
          </div>
        )}

        {/* ── POPULATED STATE ── */}
        {!isEmpty && (
          <>
            <div style={{ marginBottom: "32px" }}>
              <h1 style={{ fontSize: "26px", fontWeight: "800", color: "#2D1A0E", margin: "0 0 6px", letterSpacing: "-0.4px" }}>
                Your Calendars
              </h1>
              <p style={{ fontSize: "14px", color: "#a0623a", margin: 0 }}>
                Select a calendar to view or manage team events
              </p>
            </div>

            <div style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))",
              gap: "20px",
            }}>
              {calendars.map(cal => (
                <CalendarCard
                  key={cal.id}
                  calendar={cal}
                  onClick={() => {
                    setActiveCalendar(cal)
                    setRole(cal.role)
                    navigate("/calendar")
                  }}
                />
              ))}

              {/* Add Calendar card */}
              <button
                onClick={() => setModal("create")}
                style={{
                  background: "transparent",
                  border: "2px dashed #FFB38A",
                  borderRadius: "18px",
                  padding: "24px",
                  cursor: "pointer",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "10px",
                  minHeight: "160px",
                  transition: "all 0.15s",
                  color: "#FF9248",
                }}
                onMouseEnter={e => { e.currentTarget.style.background = "#FFF5EC"; e.currentTarget.style.borderColor = "#FF9248" }}
                onMouseLeave={e => { e.currentTarget.style.background = "transparent"; e.currentTarget.style.borderColor = "#FFB38A" }}
              >
                <div style={{
                  width: "44px", height: "44px", borderRadius: "50%",
                  background: "#FFEEDD", display: "flex", alignItems: "center", justifyContent: "center",
                }}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                    <line x1="12" y1="5" x2="12" y2="19" stroke="#FF9248" strokeWidth="2.5" strokeLinecap="round" />
                    <line x1="5" y1="12" x2="19" y2="12" stroke="#FF9248" strokeWidth="2.5" strokeLinecap="round" />
                  </svg>
                </div>
                <span style={{ fontSize: "14px", fontWeight: "700" }}>New Calendar</span>
              </button>
            </div>

            {/* Join another */}
            <div style={{ marginTop: "28px", textAlign: "center" }}>
              <button
                onClick={() => setModal("join")}
                style={{
                  background: "none", border: "none", cursor: "pointer",
                  fontSize: "14px", color: "#a0623a", fontWeight: "600",
                  textDecoration: "underline", textDecorationStyle: "dotted",
                }}
              >
                Join a calendar with an invite link
              </button>
            </div>
          </>
        )}
      </main>

      {/* ── FAB (populated state only) ── */}
      {!isEmpty && (
        <button
          onClick={() => setModal("create")}
          title="Create new calendar"
          style={{
            position: "fixed", bottom: "32px", right: "32px",
            width: "56px", height: "56px", borderRadius: "50%",
            background: "#F28C28", border: "none",
            display: "flex", alignItems: "center", justifyContent: "center",
            cursor: "pointer", boxShadow: "0 6px 20px rgba(242,140,40,0.45)",
            transition: "transform 0.15s, box-shadow 0.15s",
            zIndex: 50,
          }}
          onMouseEnter={e => { e.currentTarget.style.transform = "scale(1.08)"; e.currentTarget.style.boxShadow = "0 8px 28px rgba(242,140,40,0.55)" }}
          onMouseLeave={e => { e.currentTarget.style.transform = "scale(1)"; e.currentTarget.style.boxShadow = "0 6px 20px rgba(242,140,40,0.45)" }}
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
            <line x1="12" y1="5" x2="12" y2="19" stroke="white" strokeWidth="2.5" strokeLinecap="round" />
            <line x1="5" y1="12" x2="19" y2="12" stroke="white" strokeWidth="2.5" strokeLinecap="round" />
          </svg>
        </button>
      )}

      {/* ── CREATE MODAL ── */}
      {modal === "create" && (
        <Modal onClose={closeModal}>
          <div style={{
            background: "#FFFAF6",
            borderRadius: "20px",
            padding: "32px",
            width: "380px",
            border: "1.5px solid #FFD7B5",
            boxShadow: "0 20px 60px rgba(45,26,14,0.2)",
          }}>
            <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "24px" }}>
              <div style={{
                width: "40px", height: "40px", background: "#FF9248",
                borderRadius: "11px", display: "flex", alignItems: "center", justifyContent: "center",
              }}>
                <CalendarIcon size={20} color="white" />
              </div>
              <div>
                <h2 style={{ margin: 0, fontSize: "18px", fontWeight: "800", color: "#2D1A0E" }}>Create Calendar</h2>
                <p style={{ margin: 0, fontSize: "12px", color: "#a0623a" }}>Set up a shared team calendar</p>
              </div>
            </div>

            <Field
              label="Calendar Name *"
              type="text"
              placeholder="e.g. Engineering Team"
              value={calendarName}
              onChange={e => setCalendarName(e.target.value)}
            />
            <Field
              label="Description (optional)"
              type="text"
              placeholder="What is this calendar for?"
              value={description}
              onChange={e => setDescription(e.target.value)}
            />

            {error && (
              <p style={{ fontSize: "13px", color: "#d94f2f", background: "#FFF0EE", borderRadius: "8px", padding: "8px 12px", margin: "0 0 14px" }}>
                {error}
              </p>
            )}

            <div style={{ display: "flex", gap: "10px", marginTop: "8px" }}>
              <button
                onClick={closeModal}
                style={{
                  flex: 1, padding: "11px", borderRadius: "11px",
                  border: "1.5px solid #FFD7B5", background: "transparent",
                  fontSize: "14px", fontWeight: "600", color: "#a0623a", cursor: "pointer",
                }}
              >
                Cancel
              </button>
              <button
                onClick={handleCreate}
                disabled={loading}
                style={{
                  flex: 2, padding: "11px", borderRadius: "11px",
                  border: "none", background: loading ? "#FFB38A" : "#F28C28",
                  fontSize: "14px", fontWeight: "700", color: "white", cursor: loading ? "not-allowed" : "pointer",
                  transition: "background 0.15s",
                }}
              >
                {loading ? "Creating..." : "Create Calendar"}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* ── JOIN MODAL ── */}
      {modal === "join" && (
        <Modal onClose={closeModal}>
          <div style={{
            background: "#FFFAF6",
            borderRadius: "20px",
            padding: "32px",
            width: "380px",
            border: "1.5px solid #FFD7B5",
            boxShadow: "0 20px 60px rgba(45,26,14,0.2)",
          }}>
            <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "24px" }}>
              <div style={{
                width: "40px", height: "40px", background: "#FF9248",
                borderRadius: "11px", display: "flex", alignItems: "center", justifyContent: "center",
              }}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                  <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" stroke="white" strokeWidth="2" strokeLinecap="round" />
                  <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" stroke="white" strokeWidth="2" strokeLinecap="round" />
                </svg>
              </div>
              <div>
                <h2 style={{ margin: 0, fontSize: "18px", fontWeight: "800", color: "#2D1A0E" }}>Join Calendar</h2>
                <p style={{ margin: 0, fontSize: "12px", color: "#a0623a" }}>Enter your invite code to join</p>
              </div>
            </div>

            <Field
              label="Invite Code *"
              type="text"
              placeholder="e.g. ABC-1234"
              value={inviteCode}
              onChange={e => setInviteCode(e.target.value)}
            />

            {error && (
              <p style={{ fontSize: "13px", color: "#d94f2f", background: "#FFF0EE", borderRadius: "8px", padding: "8px 12px", margin: "0 0 14px" }}>
                {error}
              </p>
            )}

            <div style={{ display: "flex", gap: "10px", marginTop: "8px" }}>
              <button
                onClick={closeModal}
                style={{
                  flex: 1, padding: "11px", borderRadius: "11px",
                  border: "1.5px solid #FFD7B5", background: "transparent",
                  fontSize: "14px", fontWeight: "600", color: "#a0623a", cursor: "pointer",
                }}
              >
                Cancel
              </button>
              <button
                onClick={handleJoin}
                disabled={loading}
                style={{
                  flex: 2, padding: "11px", borderRadius: "11px",
                  border: "none", background: loading ? "#FFB38A" : "#F28C28",
                  fontSize: "14px", fontWeight: "700", color: "white", cursor: loading ? "not-allowed" : "pointer",
                  transition: "background 0.15s",
                }}
              >
                {loading ? "Joining..." : "Join Calendar"}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}

export default Kallen