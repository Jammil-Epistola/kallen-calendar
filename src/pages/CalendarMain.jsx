import { useState, useEffect, useCallback } from "react"
import { useNavigate } from "react-router-dom"
import { useAuth } from "../context/AuthContext"
import { useCalendar } from "../context/CalendarContext"
import {
  listenToEvents,
  listenToMembers,
  listenToJoinRequests,
  updateEventStatuses,
} from "../firebase/firestore"
import EventForm from "../components/EventForm"
import AdminPanel from "../components/AdminPanel"
import ShareModal from "../components/modals/ShareModal"
import EventDetailModal from "../components/modals/EventDetailModal"
import DayModal from "../components/modals/DayModal"
import AddEventModal from "../components/modals/AddEventModal"
import NotificationDropdown from "../components/modals/NotificationDropdown"
import { RoleBadge } from "../components/Badges"
import { Avatar } from "../components/Avatars"

import { EVENT_TYPES, STATUS_STYLE } from "../constants"
import { MONTHS, formatDisplayDate } from "../utils"

// ─── Constants ────────────────────────────────────────────────────────────────

const COLORS = {
  // Brand palette
  navbar: "#C37224",
  calBg: "#CF763A",
  mid: "#D49573",
  light1: "#D8B79B",
  light2: "#D9D7D3",

  // App surfaces
  bg: "#FDF6EE",
  surface: "#FFF0E0",
  white: "#FFFFFF",

  // Text
  dark: "#1C1A17",
  textMuted: "#7A6A5A",
  textLight: "#A89880",

  // Status
  accent: "#C37224",
}

const TYPE_DOT = Object.fromEntries(EVENT_TYPES.slice(1).map(t => [t.value, t.dot]))
const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]

// ─── Helpers ──────────────────────────────────────────────────────────────────

function pad(n) { return String(n).padStart(2, "0") }

function todayStr() {
  const t = new Date()
  return `${t.getFullYear()}-${pad(t.getMonth() + 1)}-${pad(t.getDate())}`
}

// ─── Full Calendar View ───────────────────────────────────────────────────────

function CalendarView({ events, onDayClick, onEventClick, filterType }) {
  const [year, setYear] = useState(new Date().getFullYear())
  const [month, setMonth] = useState(new Date().getMonth())

  const today = todayStr()

  const filtered = filterType === "all" ? events : events.filter(e => e.type === filterType)
  const byDate = {}
  filtered.forEach(e => {
    if (!byDate[e.date]) byDate[e.date] = []
    byDate[e.date].push(e)
  })

  function changeMonth(dir) {
    setMonth(m => {
      let nm = m + dir
      if (nm < 0) { setYear(y => y - 1); return 11 }
      if (nm > 11) { setYear(y => y + 1); return 0 }
      return nm
    })
  }

  const firstDow = new Date(year, month, 1).getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const daysInPrev = new Date(year, month, 0).getDate()
  const totalCells = Math.ceil((firstDow + daysInMonth) / 7) * 7

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%", overflow: "hidden", background: COLORS.calBg }}>
      {/* Calendar nav */}
      <div style={{
        display: "flex", alignItems: "center", justifyContent: "space-between",
        padding: "18px 24px 14px", flexShrink: 0,
        background: "rgba(0,0,0,0.12)",
      }}>
        <h2 style={{ fontSize: 20, fontWeight: 800, color: COLORS.white, margin: 0, letterSpacing: "-0.01em" }}>
          {MONTHS[month]} <span style={{ fontWeight: 400, opacity: 0.75 }}>{year}</span>
        </h2>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <button className="cal-nav-btn" onClick={() => changeMonth(-1)} title="Previous month">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none">
              <path d="M15 18l-6-6 6-6" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          <button
            className="cal-nav-btn"
            onClick={() => { setYear(new Date().getFullYear()); setMonth(new Date().getMonth()) }}
            style={{ fontSize: 13, fontWeight: 700, color: "white", width: "auto", padding: "0 14px", letterSpacing: "0.02em" }}
            title="Today"
          >
            Today
          </button>
          <button className="cal-nav-btn" onClick={() => changeMonth(1)} title="Next month">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none">
              <path d="M9 18l6-6-6-6" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </div>
      </div>

      {/* Day names */}
      <div style={{
        display: "grid", gridTemplateColumns: "repeat(7, 1fr)",
        padding: "0 16px", flexShrink: 0,
        background: "rgba(0,0,0,0.1)",
        borderBottom: "1px solid rgba(255,255,255,0.1)",
      }}>
        {DAY_NAMES.map(d => (
          <div key={d} style={{
            textAlign: "center", fontSize: 12, fontWeight: 700,
            color: "rgba(255,255,255,0.7)", padding: "8px 0",
            letterSpacing: "0.06em", textTransform: "uppercase",
          }}>
            {d}
          </div>
        ))}
      </div>

      {/* Day cells */}
      <div style={{
        flex: 1, overflowY: "auto",
        display: "grid",
        gridTemplateColumns: "repeat(7, 1fr)",
        gridAutoRows: "minmax(100px, 1fr)",
        padding: "10px 12px 16px",
        gap: 6,
        alignContent: "start",
      }}>
        {Array.from({ length: totalCells }, (_, i) => {
          const offset = i - firstDow
          const isCurrentMonth = offset >= 0 && offset < daysInMonth
          const dayNum = isCurrentMonth
            ? offset + 1
            : offset < 0
              ? daysInPrev + offset + 1
              : offset - daysInMonth + 1

          const dateKey = isCurrentMonth
            ? `${year}-${pad(month + 1)}-${pad(dayNum)}`
            : null

          const isToday = dateKey === today
          const dayEvents = dateKey ? (byDate[dateKey] || []) : []

          return (
            <div
              key={i}
              onClick={() => isCurrentMonth && onDayClick(dateKey)}
              style={{
                minHeight: 100,
                borderRadius: 12,
                border: isToday
                  ? `2px solid rgba(255,255,255,0.9)`
                  : "1px solid rgba(255,255,255,0.12)",
                background: isToday
                  ? "rgba(255,255,255,0.22)"
                  : isCurrentMonth
                    ? "rgba(255,255,255,0.1)"
                    : "rgba(0,0,0,0.08)",
                opacity: isCurrentMonth ? 1 : 0.4,
                cursor: isCurrentMonth ? "pointer" : "default",
                padding: "8px 8px 6px",
                display: "flex", flexDirection: "column",
                transition: "background 0.12s",
                overflow: "hidden",
              }}
              onMouseEnter={e => {
                if (isCurrentMonth) e.currentTarget.style.background = isToday ? "rgba(255,255,255,0.28)" : "rgba(255,255,255,0.18)"
              }}
              onMouseLeave={e => {
                e.currentTarget.style.background = isToday
                  ? "rgba(255,255,255,0.22)"
                  : isCurrentMonth ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.08)"
              }}
            >
              {/* Day number */}
              <div style={{
                fontSize: 14, fontWeight: isToday ? 800 : 600,
                color: isToday ? COLORS.dark : isCurrentMonth ? "white" : "rgba(255,255,255,0.5)",
                marginBottom: 5, flexShrink: 0,
                width: isToday ? 26 : "auto",
                height: isToday ? 26 : "auto",
                borderRadius: isToday ? "50%" : 0,
                background: isToday ? "white" : "transparent",
                display: "flex", alignItems: "center", justifyContent: isToday ? "center" : "flex-start",
                lineHeight: 1,
              }}>
                {dayNum}
              </div>

              {/* Event chips inside cell */}
              <div style={{ flex: 1, overflow: "hidden", display: "flex", flexDirection: "column", gap: 3 }}>
                {dayEvents.slice(0, 3).map(ev => (
                  <div
                    key={ev.id}
                    onClick={e => { e.stopPropagation(); onEventClick(ev) }}
                    title={ev.title}
                    style={{
                      fontSize: 11, fontWeight: 700,
                      color: "white",
                      background: TYPE_DOT[ev.type] || COLORS.accent,
                      borderRadius: 6,
                      padding: "3px 7px",
                      whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis",
                      cursor: "pointer",
                      transition: "opacity 0.12s",
                      letterSpacing: "0.01em",
                      lineHeight: 1.4,
                      boxShadow: "0 1px 3px rgba(0,0,0,0.2)",
                    }}
                    onMouseEnter={e => e.currentTarget.style.opacity = "0.8"}
                    onMouseLeave={e => e.currentTarget.style.opacity = "1"}
                  >
                    {ev.title}
                  </div>
                ))}
                {dayEvents.length > 3 && (
                  <div style={{ fontSize: 11, color: "rgba(255,255,255,0.75)", fontWeight: 600, paddingLeft: 2 }}>
                    +{dayEvents.length - 3} more
                  </div>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}


// ─── Main Component ───────────────────────────────────────────────────────────

function CalendarMain() {
  const { user, logout } = useAuth()
  const { activeCalendar, role } = useCalendar()
  const navigate = useNavigate()

  const isAdmin = role === "admin"
  const isModerator = role === "moderator"
  const canManage = isAdmin || isModerator

  const [events, setEvents] = useState([])
  const [members, setMembers] = useState([])
  const [requests, setRequests] = useState([])
  const [filterType, setFilterType] = useState("all")
  const [showForm, setShowForm] = useState(false)
  const [editingEvent, setEditingEvent] = useState(null)
  const [showAdminPanel, setShowAdminPanel] = useState(false)
  const [showShareModal, setShowShareModal] = useState(false)
  const [showNotifDrop, setShowNotifDrop] = useState(false)
  const [showMemberSidebar, setShowMemberSidebar] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(true)

  const [selectedEvent, setSelectedEvent] = useState(null)
  const [dayModal, setDayModal] = useState(null)
  const [prefillDate, setPrefillDate] = useState(null)

  // ── Firestore listeners ──
  useEffect(() => {
    if (!activeCalendar) return
    updateEventStatuses(activeCalendar.id)
    const unsubEvents = listenToEvents(activeCalendar.id, setEvents)
    const unsubMembers = listenToMembers(activeCalendar.id, setMembers)
    return () => { unsubEvents(); unsubMembers() }
  }, [activeCalendar])

  useEffect(() => {
    if (!activeCalendar || !canManage) return
    const unsub = listenToJoinRequests(activeCalendar.id, setRequests)
    return () => unsub()
  }, [activeCalendar, canManage])

  // ── Handlers ──
  function handleEdit(event) {
    setEditingEvent(event)
    setShowForm(true)
  }

  function handleCloseForm() {
    setShowForm(false)
    setEditingEvent(null)
    setPrefillDate(null)
  }

  async function handleApprove(req) {
    const { approveJoinRequest } = await import("../firebase/firestore")
    await approveJoinRequest(activeCalendar.id, req.id, req)
  }

  async function handleDeny(req) {
    const { denyJoinRequest } = await import("../firebase/firestore")
    await denyJoinRequest(activeCalendar.id, req.id)
  }

  async function handleMarkDone(event) {
    const { updateEvent } = await import("../firebase/firestore")
    await updateEvent(activeCalendar.id, event.id, { status: "past" })
  }

  async function handleDelete(eventId) {
    const { deleteEvent } = await import("../firebase/firestore")
    await deleteEvent(activeCalendar.id, eventId)
  }

  function handleDayClick(dateStr) {
    const hasEvents = events.some(e => e.date === dateStr)
    if (!hasEvents) {
      setDayModal(dateStr)
    }
  }

  function handleAddEventForDay(dateStr) {
    setPrefillDate(dateStr)
    setEditingEvent(null)
    setShowForm(true)
  }

  const upcomingCount = events.filter(e => e.status !== "past").length

  return (
    <div style={{
      display: "flex", flexDirection: "column",
      height: "100vh", background: COLORS.bg,
      fontFamily: "'DM Sans', sans-serif",
      overflow: "hidden",
    }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,300;0,9..40,400;0,9..40,500;0,9..40,600;0,9..40,700;0,9..40,800&display=swap');
        * { box-sizing: border-box; }
        ::-webkit-scrollbar { width: 5px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: ${COLORS.light1}; border-radius: 3px; }

        .filter-btn {
          display: flex; align-items: center; gap: 9px;
          width: 100%; padding: 9px 12px;
          border: none; border-radius: 10px;
          background: transparent; cursor: pointer;
          font-size: 14px; font-weight: 500;
          color: ${COLORS.textMuted}; font-family: inherit;
          transition: background 0.15s, color 0.15s;
          text-align: left;
        }
        .filter-btn:hover { background: ${COLORS.surface}; color: ${COLORS.dark}; }
        .filter-btn.active { background: ${COLORS.surface}; color: ${COLORS.accent}; font-weight: 700; }

        .icon-btn {
          width: 38px; height: 38px;
          border-radius: 10px;
          border: 1px solid rgba(255,255,255,0.25);
          background: rgba(255,255,255,0.12); cursor: pointer;
          display: flex; align-items: center; justify-content: center;
          transition: background 0.15s;
          position: relative; flex-shrink: 0;
        }
        .icon-btn:hover { background: rgba(255,255,255,0.22); }
        .icon-btn.active { background: rgba(255,255,255,0.22); }

        .cal-nav-btn {
          height: 36px;
          border-radius: 10px;
          border: 1px solid rgba(255,255,255,0.25);
          background: rgba(255,255,255,0.12); cursor: pointer;
          display: flex; align-items: center; justify-content: center;
          transition: background 0.15s;
          min-width: 36px; padding: 0 10px;
        }
        .cal-nav-btn:hover { background: rgba(255,255,255,0.22); }

        .notif-badge {
          position: absolute; top: -4px; right: -4px;
          min-width: 16px; height: 16px;
          background: #DC2626; color: white;
          font-size: 9px; font-weight: 800;
          border-radius: 10px; padding: 0 4px;
          display: flex; align-items: center; justify-content: center;
          border: 2px solid ${COLORS.navbar};
        }

        @keyframes popIn {
          from { transform: scale(0.93); opacity: 0; }
          to   { transform: scale(1);   opacity: 1; }
        }
        @keyframes slideInRight {
          from { transform: translateX(100%); }
          to   { transform: translateX(0); }
        }
      `}</style>

      {/* ── TOP NAVBAR ── */}
      <header style={{
        height: 64,
        background: COLORS.navbar,
        borderBottom: "1px solid rgba(0,0,0,0.12)",
        display: "flex", alignItems: "center",
        padding: "0 20px", gap: 14,
        flexShrink: 0, zIndex: 100,
        boxShadow: "0 2px 12px rgba(0,0,0,0.15)",
      }}>
        {/* Logo */}
        <div style={{ display: "flex", alignItems: "center", gap: 9, marginRight: 6 }}>
          <div style={{
            width: 36, height: 36, background: "rgba(255,255,255,0.18)",
            borderRadius: 10, display: "flex", alignItems: "center", justifyContent: "center",
            border: "1px solid rgba(255,255,255,0.25)",
          }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
              <rect x="3" y="4" width="18" height="17" rx="3" stroke="white" strokeWidth="2" />
              <path d="M3 9h18" stroke="white" strokeWidth="2" />
              <path d="M8 2v4M16 2v4" stroke="white" strokeWidth="2" strokeLinecap="round" />
              <rect x="7" y="13" width="3" height="3" rx="0.5" fill="white" />
              <rect x="13" y="13" width="3" height="3" rx="0.5" fill="white" />
            </svg>
          </div>
          <span style={{ fontWeight: 800, fontSize: 17, color: "white", letterSpacing: "-0.01em" }}>Kallen</span>
        </div>

        <div style={{ width: 1, height: 26, background: "rgba(255,255,255,0.2)" }} />

        <div style={{ flex: 1, minWidth: 0 }}>
          <h1 style={{ fontSize: 15, fontWeight: 700, color: "white", margin: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            {activeCalendar?.name}
          </h1>
          <p style={{ fontSize: 12, color: "rgba(255,255,255,0.65)", margin: 0 }}>
            {upcomingCount} upcoming · {members.length} members
          </p>
        </div>

        {/* Right actions */}
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>

          {/* Add event button */}
          <button
            onClick={() => { setEditingEvent(null); setPrefillDate(null); setShowForm(true) }}
            style={{
              display: "flex", alignItems: "center", gap: 7,
              background: "white", color: COLORS.accent,
              border: "none", padding: "9px 16px",
              borderRadius: 10, fontSize: 14, fontWeight: 700,
              cursor: "pointer", fontFamily: "inherit",
              transition: "opacity 0.15s",
              letterSpacing: "0.01em",
              boxShadow: "0 1px 4px rgba(0,0,0,0.12)",
            }}
          >
            <span style={{ fontSize: 18, lineHeight: 1 }}>+</span> Add Event
          </button>

          {/* Share */}
          <button className="icon-btn" onClick={() => setShowShareModal(true)} title="Share invite code">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
              <circle cx="18" cy="5" r="3" stroke="white" strokeWidth="2" />
              <circle cx="6" cy="12" r="3" stroke="white" strokeWidth="2" />
              <circle cx="18" cy="19" r="3" stroke="white" strokeWidth="2" />
              <path d="M8.59 13.51l6.83 3.98M15.41 6.51l-6.82 3.98" stroke="white" strokeWidth="2" />
            </svg>
          </button>

          {/* Notifications */}
          {canManage && (
            <div style={{ position: "relative" }}>
              <button
                className={`icon-btn ${showNotifDrop ? "active" : ""}`}
                onClick={() => setShowNotifDrop(p => !p)}
                title="Join requests"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                  <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  <path d="M13.73 21a2 2 0 0 1-3.46 0" stroke="white" strokeWidth="2" strokeLinecap="round" />
                </svg>
                {requests.length > 0 && <div className="notif-badge">{requests.length}</div>}
              </button>
              <NotificationDropdown
                isOpen={showNotifDrop}
                requests={requests}
                onApprove={handleApprove}
                onDeny={handleDeny}
                onClose={() => setShowNotifDrop(false)}
              />
            </div>
          )}

          {/* Members */}
          <button
            className={`icon-btn ${showMemberSidebar ? "active" : ""}`}
            onClick={() => setShowMemberSidebar(p => !p)}
            title="Members"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
              <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" stroke="white" strokeWidth="2" strokeLinecap="round" />
              <circle cx="9" cy="7" r="4" stroke="white" strokeWidth="2" />
              <path d="M23 21v-2a4 4 0 0 0-3-3.87" stroke="white" strokeWidth="2" strokeLinecap="round" />
              <path d="M16 3.13a4 4 0 0 1 0 7.75" stroke="white" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </button>

          {/* Admin panel */}
          {canManage && (
            <button
              className="icon-btn"
              onClick={() => setShowAdminPanel(true)}
              title={isAdmin ? "Admin Panel" : "Moderator Panel"}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                <path d="M12 2L3 7l9 5 9-5-9-5z" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M3 17l9 5 9-5" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M3 12l9 5 9-5" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          )}

          <div style={{ width: 1, height: 26, background: "rgba(255,255,255,0.2)" }} />

          {/* User */}
          <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
            <Avatar src={user?.photoURL} name={user?.displayName} size={32} />
            <div style={{ lineHeight: 1.3 }}>
              <p style={{ fontSize: 13, fontWeight: 700, color: "white", margin: 0, whiteSpace: "nowrap" }}>
                {user?.displayName?.split(" ")[0]}
              </p>
              <RoleBadge role={role} />
            </div>
          </div>

          <button
            onClick={logout}
            style={{
              fontSize: 13, fontWeight: 600, padding: "7px 13px",
              borderRadius: 9, border: "1px solid rgba(255,255,255,0.25)",
              background: "rgba(255,255,255,0.12)", color: "rgba(255,255,255,0.85)",
              cursor: "pointer", fontFamily: "inherit",
              transition: "background 0.15s",
            }}
          >
            Logout
          </button>

          <button
            onClick={() => navigate("/dashboard")}
            style={{
              fontSize: 13, fontWeight: 600, padding: "7px 13px",
              borderRadius: 9, border: "1px solid rgba(51, 12, 12, 0.25)",
              background: "rgba(255,255,255,0.12)", color: "rgba(255,255,255,0.85)",
              cursor: "pointer", fontFamily: "inherit",
              transition: "background 0.15s",
            }}
          >
            ← Dashboard
          </button>
        </div>
      </header>

      {/* ── BODY ── */}
      <div style={{ display: "flex", flex: 1, overflow: "hidden" }}>

        {/* ── LEFT SIDEBAR — filters ── */}
        <aside style={{
          width: sidebarOpen ? 230 : 0,
          minWidth: sidebarOpen ? 230 : 0,
          background: COLORS.white,
          borderRight: `1px solid ${COLORS.light2}`,
          display: "flex", flexDirection: "column",
          overflow: "hidden",
          transition: "width 0.2s ease, min-width 0.2s ease",
          flexShrink: 0,
        }}>
          <div style={{ padding: "20px 14px", flex: 1, overflowY: "auto" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
              <p style={{ fontSize: 11, fontWeight: 800, color: COLORS.textLight, letterSpacing: "0.1em", textTransform: "uppercase", margin: 0 }}>
                Filter by Type
              </p>
              <button
                style={{
                  width: 28, height: 28, borderRadius: 8,
                  border: `1px solid ${COLORS.light2}`,
                  background: COLORS.bg, cursor: "pointer",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  transition: "background 0.15s",
                }}
                onClick={() => setSidebarOpen(false)} title="Collapse"
              >
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none">
                  <path d="M15 18l-6-6 6-6" stroke={COLORS.dark} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            </div>

            {EVENT_TYPES.map(t => (
              <button
                key={t.value}
                className={`filter-btn ${filterType === t.value ? "active" : ""}`}
                onClick={() => setFilterType(t.value)}
              >
                <div style={{
                  width: 9, height: 9, borderRadius: "50%",
                  background: filterType === t.value ? t.dot : COLORS.light2,
                  flexShrink: 0,
                  transition: "background 0.15s",
                }} />
                {t.label}
              </button>
            ))}

            <div style={{ height: 1, background: COLORS.light2, margin: "18px 4px" }} />

            <p style={{ fontSize: 11, fontWeight: 800, color: COLORS.textLight, letterSpacing: "0.1em", textTransform: "uppercase", margin: "0 0 12px 4px" }}>
              Summary
            </p>
            {[
              { label: "Upcoming", value: events.filter(e => e.status === "upcoming").length, color: "#2563EB" },
              { label: "Ongoing", value: events.filter(e => e.status === "ongoing").length, color: "#15803D" },
              { label: "Past", value: events.filter(e => e.status === "past").length, color: COLORS.textMuted },
            ].map(s => (
              <div key={s.label} style={{
                display: "flex", justifyContent: "space-between", alignItems: "center",
                padding: "6px 12px", borderRadius: 10, marginBottom: 3,
              }}>
                <span style={{ fontSize: 13, color: COLORS.textMuted }}>{s.label}</span>
                <span style={{
                  fontSize: 13, fontWeight: 800, color: s.color,
                  background: s.color + "18", padding: "2px 10px", borderRadius: 10,
                }}>
                  {s.value}
                </span>
              </div>
            ))}
          </div>
        </aside>

        {/* ── MAIN CONTENT — full calendar ── */}
        <main style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden", minWidth: 0 }}>
          {/* Collapsed sidebar toggle */}
          {!sidebarOpen && (
            <div style={{ padding: "10px 14px 0", flexShrink: 0, background: COLORS.calBg }}>
              <button
                style={{
                  height: 34, width: 34, borderRadius: 9,
                  border: "1px solid rgba(255,255,255,0.3)",
                  background: "rgba(255,255,255,0.15)",
                  cursor: "pointer",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  transition: "background 0.15s",
                }}
                onClick={() => setSidebarOpen(true)} title="Expand sidebar"
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none">
                  <path d="M3 6h18M3 12h18M3 18h18" stroke="white" strokeWidth="2" strokeLinecap="round" />
                </svg>
              </button>
            </div>
          )}

          <CalendarView
            events={events}
            filterType={filterType}
            onDayClick={handleDayClick}
            onEventClick={setSelectedEvent}
          />
        </main>

        {/* ── RIGHT SIDEBAR — members ── */}
        {showMemberSidebar && (
          <aside style={{
            width: 250, flexShrink: 0,
            background: COLORS.white,
            borderLeft: `1px solid ${COLORS.light2}`,
            display: "flex", flexDirection: "column",
            animation: "slideInRight 0.2s ease",
            overflowY: "auto",
          }}>
            <div style={{ padding: "18px 16px 0" }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
                <p style={{ fontSize: 11, fontWeight: 800, color: COLORS.textLight, letterSpacing: "0.1em", textTransform: "uppercase", margin: 0 }}>
                  Members · {members.length}
                </p>
                <button onClick={() => setShowMemberSidebar(false)} style={{ background: "none", border: "none", cursor: "pointer", color: COLORS.textMuted, fontSize: 16, lineHeight: 1 }}>✕</button>
              </div>
              {members.map(m => (
                <div key={m.id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "9px 0", borderBottom: `1px solid ${COLORS.bg}` }}>
                  <Avatar src={m.photoURL} name={m.displayName} size={32} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p style={{ fontSize: 14, fontWeight: 600, color: COLORS.dark, margin: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {m.displayName}
                      {m.id === user?.uid && <span style={{ fontSize: 11, color: COLORS.textMuted, fontWeight: 400, marginLeft: 5 }}>you</span>}
                    </p>
                    <RoleBadge role={m.role} />
                  </div>
                </div>
              ))}
            </div>
          </aside>
        )}
      </div>

      {/* ── MODALS & PANELS ── */}

      {/* Event Form modal — larger, more spacious */}
      <AddEventModal isOpen={showForm} onClose={handleCloseForm}>
        <EventForm
          existingEvent={editingEvent}
          prefillDate={prefillDate}
          onClose={handleCloseForm}
        />
      </AddEventModal>

      <ShareModal isOpen={showShareModal} inviteCode={activeCalendar?.inviteCode} onClose={() => setShowShareModal(false)} />

      {showAdminPanel && (
        <AdminPanel onClose={() => setShowAdminPanel(false)} />
      )}

      <EventDetailModal
        isOpen={!!selectedEvent}
        event={selectedEvent}
        onClose={() => setSelectedEvent(null)}
        onMarkDone={handleMarkDone}
        onDelete={handleDelete}
        onEdit={handleEdit}
      />

      <DayModal
        isOpen={!!dayModal}
        dateStr={dayModal}
        onClose={() => setDayModal(null)}
        onAddEvent={handleAddEventForDay}
      />
    </div>
  )
}

export default CalendarMain