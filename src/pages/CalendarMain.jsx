import { useState, useEffect, useCallback } from "react"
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

// ─── Constants ────────────────────────────────────────────────────────────────

const COLORS = {
  bg:        "#F9F6EE",
  surface:   "#FFD7B5",
  mid:       "#FFB38A",
  primary:   "#FF9248",
  accent:    "#F28C28",
  dark:      "#1e2a3a",
  textMuted: "#64748b",
  white:     "#ffffff",
}

const EVENT_TYPES = [
  { value: "all",         label: "All Events",          dot: "#94a3b8" },
  { value: "exploratory", label: "Exploratory Meeting", dot: "#8b5cf6" },
  { value: "alignment",   label: "Alignment Meeting",   dot: "#3b82f6" },
  { value: "fdp",         label: "FDP",                 dot: "#f97316" },
  { value: "careerfair",  label: "Career Fair",         dot: "#eab308" },
  { value: "internal",    label: "Internal Meeting",    dot: "#22c55e" },
]

const TYPE_DOT = Object.fromEntries(EVENT_TYPES.slice(1).map(t => [t.value, t.dot]))

const ROLE_COLORS = {
  admin:     { bg: "#fff3e0", color: "#f28c28" },
  moderator: { bg: "#e8f4fd", color: "#3b82f6" },
  member:    { bg: "#f1f5f9", color: "#64748b" },
}

const STATUS_STYLE = {
  upcoming: { bg: "#eff6ff", color: "#3b82f6" },
  ongoing:  { bg: "#f0fdf4", color: "#22c55e" },
  past:     { bg: "#f1f5f9", color: "#94a3b8" },
}

const MONTHS = [
  "January","February","March","April","May","June",
  "July","August","September","October","November","December",
]

const DAY_NAMES = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"]

// ─── Helpers ──────────────────────────────────────────────────────────────────

function pad(n) { return String(n).padStart(2, "0") }

function todayStr() {
  const t = new Date()
  return `${t.getFullYear()}-${pad(t.getMonth() + 1)}-${pad(t.getDate())}`
}

function formatDisplayDate(dateStr) {
  if (!dateStr) return ""
  const [y, m, d] = dateStr.split("-")
  return `${MONTHS[+m - 1]} ${parseInt(d)}, ${y}`
}

// ─── Small reusable components ────────────────────────────────────────────────

function Avatar({ src, name, size = 32 }) {
  const fallback = `https://ui-avatars.com/api/?name=${encodeURIComponent(name || "U")}&background=FFD7B5&color=F28C28&bold=true`
  return (
    <img
      src={src || fallback}
      alt={name}
      style={{
        width: size, height: size,
        borderRadius: "50%",
        objectFit: "cover",
        border: "2px solid white",
        flexShrink: 0,
      }}
    />
  )
}

function RoleBadge({ role }) {
  const c = ROLE_COLORS[role] || ROLE_COLORS.member
  const labels = { admin: "Admin", moderator: "Mod", member: "Member" }
  return (
    <span style={{
      fontSize: 10, fontWeight: 700,
      background: c.bg, color: c.color,
      padding: "2px 7px", borderRadius: 20,
    }}>
      {labels[role] || role}
    </span>
  )
}

// ─── Share Modal ──────────────────────────────────────────────────────────────

function ShareModal({ inviteCode, onClose }) {
  const [copied, setCopied] = useState(false)
  function handleCopy() {
    navigator.clipboard.writeText(inviteCode)
    setCopied(true)
    setTimeout(() => setCopied(false), 2500)
  }
  return (
    <div
      onClick={onClose}
      style={{
        position: "fixed", inset: 0,
        background: "rgba(0,0,0,0.4)",
        zIndex: 300,
        display: "flex", alignItems: "center", justifyContent: "center",
      }}
    >
      <div
        onClick={e => e.stopPropagation()}
        style={{
          background: COLORS.bg,
          borderRadius: 20, padding: 32,
          width: 380, maxWidth: "90vw",
          boxShadow: "0 24px 60px rgba(0,0,0,0.15)",
          animation: "popIn 0.2s ease",
        }}
      >
        <h3 style={{ fontSize: 18, fontWeight: 700, color: COLORS.dark, margin: "0 0 6px" }}>
          Invite Team Members
        </h3>
        <p style={{ fontSize: 13, color: COLORS.textMuted, margin: "0 0 24px" }}>
          Share this code. Members will be placed in a queue until approved.
        </p>
        <div style={{
          background: "white", border: `2px dashed ${COLORS.mid}`,
          borderRadius: 14, padding: "20px 24px",
          textAlign: "center", marginBottom: 16,
        }}>
          <p style={{ fontSize: 11, fontWeight: 600, color: COLORS.textMuted, letterSpacing: "0.08em", margin: "0 0 8px", textTransform: "uppercase" }}>
            Invite Code
          </p>
          <p style={{ fontFamily: "monospace", fontSize: 32, fontWeight: 800, letterSpacing: "0.25em", color: COLORS.accent, margin: 0 }}>
            {inviteCode}
          </p>
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          <button
            onClick={handleCopy}
            style={{
              flex: 1,
              background: copied ? "#f0fdf4" : COLORS.accent,
              color: copied ? "#16a34a" : "white",
              border: `1px solid ${copied ? "#bbf7d0" : "transparent"}`,
              padding: "12px 0", borderRadius: 12, fontSize: 14, fontWeight: 600,
              cursor: "pointer", transition: "all 0.2s", fontFamily: "inherit",
            }}
          >
            {copied ? "✓ Copied!" : "Copy Code"}
          </button>
          <button
            onClick={onClose}
            style={{
              background: "white", color: COLORS.dark,
              border: "1px solid #e2e8f0",
              padding: "12px 20px", borderRadius: 12, fontSize: 14, fontWeight: 600,
              cursor: "pointer", fontFamily: "inherit",
            }}
          >
            Done
          </button>
        </div>
      </div>
    </div>
  )
}

// ─── Notification Dropdown ────────────────────────────────────────────────────

function NotificationDropdown({ requests, onApprove, onDeny, onClose }) {
  return (
    <div style={{
      position: "absolute", top: "calc(100% + 10px)", right: 0,
      width: 340, background: COLORS.bg,
      borderRadius: 16, boxShadow: "0 12px 40px rgba(0,0,0,0.15)",
      border: "1px solid #f1f5f9", zIndex: 150,
      animation: "popIn 0.15s ease", overflow: "hidden",
    }}>
      <div style={{
        padding: "14px 16px 10px", borderBottom: "1px solid #f1f5f9",
        display: "flex", alignItems: "center", justifyContent: "space-between",
      }}>
        <span style={{ fontSize: 13, fontWeight: 700, color: COLORS.dark }}>Join Requests</span>
        <button onClick={onClose} style={{ background: "none", border: "none", cursor: "pointer", color: COLORS.textMuted, fontSize: 14 }}>✕</button>
      </div>
      <div style={{ maxHeight: 360, overflowY: "auto" }}>
        {requests.length === 0 ? (
          <div style={{ padding: "24px 16px", textAlign: "center", color: COLORS.textMuted, fontSize: 13 }}>
            No pending requests
          </div>
        ) : requests.map(req => (
          <div key={req.id} style={{
            padding: "12px 16px", borderBottom: "1px solid #f8fafc",
            display: "flex", alignItems: "center", gap: 10,
          }}>
            <Avatar src={req.photoURL} name={req.displayName} size={36} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <p style={{ fontSize: 13, fontWeight: 600, color: COLORS.dark, margin: 0 }}>{req.displayName}</p>
              <p style={{ fontSize: 11, color: COLORS.textMuted, margin: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{req.email}</p>
            </div>
            <div style={{ display: "flex", gap: 6, flexShrink: 0 }}>
              <button onClick={() => onApprove(req)} style={{ fontSize: 11, fontWeight: 700, padding: "4px 10px", borderRadius: 8, cursor: "pointer", background: "#f0fdf4", color: "#16a34a", border: "1px solid #bbf7d0" }}>✓</button>
              <button onClick={() => onDeny(req)}    style={{ fontSize: 11, fontWeight: 700, padding: "4px 10px", borderRadius: 8, cursor: "pointer", background: "#fff5f5", color: "#ef4444", border: "1px solid #fecaca" }}>✕</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

// ─── Event Detail Modal ───────────────────────────────────────────────────────

function EventDetailModal({ event, onClose, onMarkDone, onDelete, onEdit }) {
  const typeInfo = EVENT_TYPES.find(t => t.value === event.type) || EVENT_TYPES[0]
  const ss = STATUS_STYLE[event.status] || STATUS_STYLE.past

  return (
    <div
      onClick={onClose}
      style={{
        position: "fixed", inset: 0,
        background: "rgba(0,0,0,0.45)",
        zIndex: 300,
        display: "flex", alignItems: "center", justifyContent: "center",
      }}
    >
      <div
        onClick={e => e.stopPropagation()}
        style={{
          background: COLORS.white,
          borderRadius: 20, padding: 28,
          width: 420, maxWidth: "92vw",
          boxShadow: "0 24px 60px rgba(0,0,0,0.18)",
          animation: "popIn 0.2s ease",
          position: "relative",
        }}
      >
        {/* Close */}
        <button
          onClick={onClose}
          style={{
            position: "absolute", top: 16, right: 16,
            width: 28, height: 28, borderRadius: 8,
            border: "1px solid #e2e8f0", background: "#f8fafc",
            cursor: "pointer", fontSize: 14, color: COLORS.textMuted,
            display: "flex", alignItems: "center", justifyContent: "center",
            fontFamily: "inherit",
          }}
        >
          ✕
        </button>

        {/* Type chip */}
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14 }}>
          <div style={{ width: 10, height: 10, borderRadius: "50%", background: typeInfo.dot, flexShrink: 0 }} />
          <span style={{ fontSize: 11, fontWeight: 700, color: typeInfo.dot, textTransform: "uppercase", letterSpacing: "0.07em" }}>
            {typeInfo.label}
          </span>
          <span style={{
            marginLeft: "auto",
            fontSize: 11, fontWeight: 700,
            background: ss.bg, color: ss.color,
            padding: "2px 10px", borderRadius: 20,
          }}>
            {event.status}
          </span>
        </div>

        {/* Title */}
        <h2 style={{ fontSize: 20, fontWeight: 700, color: COLORS.dark, margin: "0 0 6px", paddingRight: 32 }}>
          {event.title}
        </h2>

        {/* Date + time */}
        <p style={{ fontSize: 13, color: COLORS.textMuted, margin: "0 0 16px" }}>
          📅 {formatDisplayDate(event.date)}
          {event.startTime && ` · ${event.startTime}`}
          {event.endTime && ` – ${event.endTime}`}
        </p>

        {/* Description */}
        {event.description && (
          <div style={{
            background: COLORS.bg, borderRadius: 12,
            padding: "12px 16px", marginBottom: 20,
          }}>
            <p style={{ fontSize: 13, color: COLORS.dark, margin: 0, lineHeight: 1.6 }}>
              {event.description}
            </p>
          </div>
        )}

        {/* Location */}
        {event.location && (
          <p style={{ fontSize: 13, color: COLORS.textMuted, margin: "0 0 20px" }}>
            📍 {event.location}
          </p>
        )}

        <div style={{ height: 1, background: "#f1f5f9", margin: "0 0 18px" }} />

        {/* Actions */}
        <div style={{ display: "flex", gap: 10 }}>
          {event.status !== "past" && (
            <button
              onClick={() => { onMarkDone(event); onClose() }}
              style={{
                flex: 1,
                background: "#f0fdf4", color: "#16a34a",
                border: "1px solid #bbf7d0",
                padding: "10px 0", borderRadius: 12,
                fontSize: 13, fontWeight: 600,
                cursor: "pointer", fontFamily: "inherit",
                transition: "all 0.15s",
              }}
            >
              ✓ Mark as Done
            </button>
          )}
          <button
            onClick={() => { onEdit(event); onClose() }}
            style={{
              flex: 1,
              background: "#eff6ff", color: "#3b82f6",
              border: "1px solid #bfdbfe",
              padding: "10px 0", borderRadius: 12,
              fontSize: 13, fontWeight: 600,
              cursor: "pointer", fontFamily: "inherit",
            }}
          >
            ✎ Edit
          </button>
          <button
            onClick={() => { onDelete(event.id); onClose() }}
            style={{
              flex: 1,
              background: "#fff5f5", color: "#ef4444",
              border: "1px solid #fecaca",
              padding: "10px 0", borderRadius: 12,
              fontSize: 13, fontWeight: 600,
              cursor: "pointer", fontFamily: "inherit",
            }}
          >
            🗑 Delete
          </button>
        </div>
      </div>
    </div>
  )
}

// ─── Full Calendar View ───────────────────────────────────────────────────────

function CalendarView({ events, onDayClick, onEventClick, filterType }) {
  const [year, setYear] = useState(new Date().getFullYear())
  const [month, setMonth] = useState(new Date().getMonth())

  const today = todayStr()

  // Filtered events grouped by date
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
    <div style={{ display: "flex", flexDirection: "column", height: "100%", overflow: "hidden" }}>
      {/* Calendar nav */}
      <div style={{
        display: "flex", alignItems: "center", justifyContent: "space-between",
        padding: "14px 20px 10px", flexShrink: 0,
      }}>
        <h2 style={{ fontSize: 16, fontWeight: 700, color: COLORS.dark, margin: 0 }}>
          {MONTHS[month]} {year}
        </h2>
        <div style={{ display: "flex", gap: 6 }}>
          <button className="icon-btn" onClick={() => changeMonth(-1)} title="Previous month">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
              <path d="M15 18l-6-6 6-6" stroke={COLORS.dark} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </button>
          <button
            className="icon-btn"
            onClick={() => { setYear(new Date().getFullYear()); setMonth(new Date().getMonth()) }}
            style={{ fontSize: 11, fontWeight: 600, color: COLORS.accent, width: "auto", padding: "0 10px" }}
            title="Today"
          >
            Today
          </button>
          <button className="icon-btn" onClick={() => changeMonth(1)} title="Next month">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
              <path d="M9 18l6-6-6-6" stroke={COLORS.dark} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </button>
        </div>
      </div>

      {/* Day names */}
      <div style={{
        display: "grid", gridTemplateColumns: "repeat(7, 1fr)",
        padding: "0 16px", flexShrink: 0,
        borderBottom: "1px solid #f1f5f9",
      }}>
        {DAY_NAMES.map(d => (
          <div key={d} style={{
            textAlign: "center", fontSize: 11, fontWeight: 700,
            color: COLORS.textMuted, padding: "6px 0",
            letterSpacing: "0.04em", textTransform: "uppercase",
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
        gridAutoRows: "1fr",
        padding: "4px 12px 12px",
        gap: 3,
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

          // Dominant event color for the day number
          const dominantEvent = dayEvents[0]
          const numColor = dominantEvent
            ? (TYPE_DOT[dominantEvent.type] || COLORS.accent)
            : isToday ? COLORS.accent : null

          return (
            <div
              key={i}
              onClick={() => isCurrentMonth && onDayClick(dateKey)}
              style={{
                minHeight: 72,
                borderRadius: 10,
                border: isToday
                  ? `2px solid ${COLORS.accent}`
                  : "1px solid transparent",
                background: isToday ? "#FFF8F0" : isCurrentMonth ? COLORS.white : "transparent",
                opacity: isCurrentMonth ? 1 : 0.35,
                cursor: isCurrentMonth ? "pointer" : "default",
                padding: "6px 6px 5px",
                display: "flex", flexDirection: "column",
                transition: "background 0.12s, border-color 0.12s",
                overflow: "hidden",
              }}
              onMouseEnter={e => {
                if (isCurrentMonth) e.currentTarget.style.background = isToday ? "#FFF3E0" : "#FFF8F2"
              }}
              onMouseLeave={e => {
                e.currentTarget.style.background = isToday ? "#FFF8F0" : isCurrentMonth ? COLORS.white : "transparent"
              }}
            >
              {/* Day number */}
              <div style={{
                fontSize: 12, fontWeight: numColor ? 700 : 500,
                color: numColor || (isCurrentMonth ? COLORS.dark : COLORS.textMuted),
                marginBottom: 3, flexShrink: 0,
                background: isToday ? COLORS.accent : "transparent",
                color: isToday ? COLORS.white : numColor || (isCurrentMonth ? COLORS.dark : COLORS.textMuted),
                width: isToday ? 22 : "auto",
                height: isToday ? 22 : "auto",
                borderRadius: isToday ? "50%" : 0,
                display: "flex", alignItems: "center", justifyContent: isToday ? "center" : "flex-start",
                lineHeight: 1,
              }}>
                {dayNum}
              </div>

              {/* Event chips inside cell */}
              <div style={{ flex: 1, overflow: "hidden", display: "flex", flexDirection: "column", gap: 2 }}>
                {dayEvents.slice(0, 2).map(ev => (
                  <div
                    key={ev.id}
                    onClick={e => { e.stopPropagation(); onEventClick(ev) }}
                    title={ev.title}
                    style={{
                      fontSize: 10, fontWeight: 600,
                      color: TYPE_DOT[ev.type] || COLORS.accent,
                      background: (TYPE_DOT[ev.type] || COLORS.accent) + "1a",
                      borderLeft: `2px solid ${TYPE_DOT[ev.type] || COLORS.accent}`,
                      borderRadius: "0 4px 4px 0",
                      padding: "1px 4px",
                      whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis",
                      cursor: "pointer",
                      transition: "opacity 0.12s",
                    }}
                    onMouseEnter={e => e.currentTarget.style.opacity = "0.7"}
                    onMouseLeave={e => e.currentTarget.style.opacity = "1"}
                  >
                    {ev.title}
                  </div>
                ))}
                {dayEvents.length > 2 && (
                  <div style={{ fontSize: 9, color: COLORS.textMuted, fontWeight: 600, paddingLeft: 2 }}>
                    +{dayEvents.length - 2} more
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

// ─── Day Click Modal (add event for date) ─────────────────────────────────────

function DayModal({ dateStr, onClose, onAddEvent }) {
  return (
    <div
      onClick={onClose}
      style={{
        position: "fixed", inset: 0,
        background: "rgba(0,0,0,0.4)",
        zIndex: 300,
        display: "flex", alignItems: "center", justifyContent: "center",
      }}
    >
      <div
        onClick={e => e.stopPropagation()}
        style={{
          background: COLORS.white, borderRadius: 20, padding: 28,
          width: 340, maxWidth: "90vw",
          boxShadow: "0 24px 60px rgba(0,0,0,0.15)",
          animation: "popIn 0.2s ease",
          position: "relative",
        }}
      >
        <button
          onClick={onClose}
          style={{
            position: "absolute", top: 14, right: 14,
            width: 28, height: 28, borderRadius: 8,
            border: "1px solid #e2e8f0", background: "#f8fafc",
            cursor: "pointer", fontSize: 14, color: COLORS.textMuted,
            display: "flex", alignItems: "center", justifyContent: "center",
            fontFamily: "inherit",
          }}
        >✕</button>
        <h3 style={{ fontSize: 16, fontWeight: 700, color: COLORS.dark, margin: "0 0 4px" }}>
          {formatDisplayDate(dateStr)}
        </h3>
        <p style={{ fontSize: 13, color: COLORS.textMuted, margin: "0 0 22px" }}>
          No events on this day. Want to add one?
        </p>
        <div style={{ display: "flex", gap: 10 }}>
          <button
            onClick={() => { onAddEvent(dateStr); onClose() }}
            style={{
              flex: 1, background: COLORS.accent, color: "white",
              border: "none", padding: "11px 0", borderRadius: 12,
              fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: "inherit",
            }}
          >
            + Add Event
          </button>
          <button
            onClick={onClose}
            style={{
              background: "white", color: COLORS.dark,
              border: "1px solid #e2e8f0",
              padding: "11px 18px", borderRadius: 12,
              fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: "inherit",
            }}
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  )
}

// ─── Main Component ───────────────────────────────────────────────────────────

function CalendarMain() {
  const { user, logout } = useAuth()
  const { activeCalendar, role } = useCalendar()

  const isAdmin     = role === "admin"
  const isModerator = role === "moderator"
  const canManage   = isAdmin || isModerator

  const [events, setEvents]                     = useState([])
  const [members, setMembers]                   = useState([])
  const [requests, setRequests]                 = useState([])
  const [filterType, setFilterType]             = useState("all")
  const [showForm, setShowForm]                 = useState(false)
  const [editingEvent, setEditingEvent]         = useState(null)
  const [showAdminPanel, setShowAdminPanel]     = useState(false)
  const [showShareModal, setShowShareModal]     = useState(false)
  const [showNotifDrop, setShowNotifDrop]       = useState(false)
  const [showMemberSidebar, setShowMemberSidebar] = useState(false)
  const [sidebarOpen, setSidebarOpen]           = useState(true)

  // Calendar UI state
  const [selectedEvent, setSelectedEvent]       = useState(null)  // detail modal
  const [dayModal, setDayModal]                 = useState(null)  // empty-day modal
  const [prefillDate, setPrefillDate]           = useState(null)  // date to prefill on EventForm

  // ── Firestore listeners ──
  useEffect(() => {
    if (!activeCalendar) return
    updateEventStatuses(activeCalendar.id)
    const unsubEvents  = listenToEvents(activeCalendar.id, setEvents)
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

  // Clicking a calendar date
  function handleDayClick(dateStr) {
    const hasEvents = events.some(e => e.date === dateStr)
    if (!hasEvents) {
      setDayModal(dateStr)
    }
    // If date has events, individual event chips handle clicks themselves
  }

  // "Add event" from empty-day modal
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
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500;600;700&display=swap');
        * { box-sizing: border-box; }
        ::-webkit-scrollbar { width: 5px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: #FFD7B5; border-radius: 3px; }

        .filter-btn {
          display: flex; align-items: center; gap: 8px;
          width: 100%; padding: 8px 12px;
          border: none; border-radius: 10px;
          background: transparent; cursor: pointer;
          font-size: 13px; font-weight: 500;
          color: #64748b; font-family: inherit;
          transition: background 0.15s, color 0.15s;
          text-align: left;
        }
        .filter-btn:hover { background: #FFD7B5; color: #1e2a3a; }
        .filter-btn.active { background: #FFD7B5; color: #F28C28; font-weight: 700; }

        .icon-btn {
          width: 38px; height: 38px;
          border-radius: 10px;
          border: 1px solid #f1f5f9;
          background: white; cursor: pointer;
          display: flex; align-items: center; justify-content: center;
          transition: background 0.15s, border-color 0.15s;
          position: relative; flex-shrink: 0;
        }
        .icon-btn:hover { background: #FFD7B5; border-color: #FFB38A; }
        .icon-btn.active { background: #FFD7B5; border-color: #FFB38A; }

        .notif-badge {
          position: absolute; top: -4px; right: -4px;
          min-width: 16px; height: 16px;
          background: #ef4444; color: white;
          font-size: 9px; font-weight: 800;
          border-radius: 10px; padding: 0 4px;
          display: flex; align-items: center; justify-content: center;
          border: 2px solid ${COLORS.bg};
        }

        @keyframes popIn {
          from { transform: scale(0.9); opacity: 0; }
          to   { transform: scale(1);   opacity: 1; }
        }
        @keyframes slideInRight {
          from { transform: translateX(100%); }
          to   { transform: translateX(0); }
        }
      `}</style>

      {/* ── TOP NAVBAR ── */}
      <header style={{
        height: 60,
        background: COLORS.white,
        borderBottom: "1px solid #f1f5f9",
        display: "flex", alignItems: "center",
        padding: "0 20px", gap: 12,
        flexShrink: 0, zIndex: 100,
      }}>
        {/* Logo */}
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginRight: 8 }}>
          <div style={{
            width: 32, height: 32, background: COLORS.accent,
            borderRadius: 9, display: "flex", alignItems: "center", justifyContent: "center",
          }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
              <rect x="3" y="4" width="18" height="17" rx="3" stroke="white" strokeWidth="2"/>
              <path d="M3 9h18" stroke="white" strokeWidth="2"/>
              <path d="M8 2v4M16 2v4" stroke="white" strokeWidth="2" strokeLinecap="round"/>
              <rect x="7" y="13" width="3" height="3" rx="0.5" fill="white"/>
              <rect x="13" y="13" width="3" height="3" rx="0.5" fill="white"/>
            </svg>
          </div>
          <span style={{ fontWeight: 700, fontSize: 16, color: COLORS.dark }}>Kallen</span>
        </div>

        <div style={{ width: 1, height: 24, background: "#e2e8f0" }} />

        <div style={{ flex: 1, minWidth: 0 }}>
          <h1 style={{ fontSize: 15, fontWeight: 700, color: COLORS.dark, margin: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            {activeCalendar?.name}
          </h1>
          <p style={{ fontSize: 11, color: COLORS.textMuted, margin: 0 }}>
            {upcomingCount} upcoming · {members.length} members
          </p>
        </div>

        {/* Right actions */}
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>

          {/* Add event button */}
          <button
            onClick={() => { setEditingEvent(null); setPrefillDate(null); setShowForm(true) }}
            style={{
              display: "flex", alignItems: "center", gap: 6,
              background: COLORS.accent, color: "white",
              border: "none", padding: "8px 14px",
              borderRadius: 10, fontSize: 13, fontWeight: 600,
              cursor: "pointer", fontFamily: "inherit",
              transition: "background 0.15s",
            }}
          >
            <span style={{ fontSize: 18, lineHeight: 1 }}>+</span> Add Event
          </button>

          {/* Share */}
          <button className="icon-btn" onClick={() => setShowShareModal(true)} title="Share invite code">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
              <circle cx="18" cy="5" r="3" stroke={COLORS.accent} strokeWidth="2"/>
              <circle cx="6" cy="12" r="3" stroke={COLORS.accent} strokeWidth="2"/>
              <circle cx="18" cy="19" r="3" stroke={COLORS.accent} strokeWidth="2"/>
              <path d="M8.59 13.51l6.83 3.98M15.41 6.51l-6.82 3.98" stroke={COLORS.accent} strokeWidth="2"/>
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
                  <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" stroke={COLORS.dark} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  <path d="M13.73 21a2 2 0 0 1-3.46 0" stroke={COLORS.dark} strokeWidth="2" strokeLinecap="round"/>
                </svg>
                {requests.length > 0 && <div className="notif-badge">{requests.length}</div>}
              </button>
              {showNotifDrop && (
                <NotificationDropdown
                  requests={requests}
                  onApprove={handleApprove}
                  onDeny={handleDeny}
                  onClose={() => setShowNotifDrop(false)}
                />
              )}
            </div>
          )}

          {/* Members */}
          <button
            className={`icon-btn ${showMemberSidebar ? "active" : ""}`}
            onClick={() => setShowMemberSidebar(p => !p)}
            title="Members"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
              <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" stroke={COLORS.dark} strokeWidth="2" strokeLinecap="round"/>
              <circle cx="9" cy="7" r="4" stroke={COLORS.dark} strokeWidth="2"/>
              <path d="M23 21v-2a4 4 0 0 0-3-3.87" stroke={COLORS.dark} strokeWidth="2" strokeLinecap="round"/>
              <path d="M16 3.13a4 4 0 0 1 0 7.75" stroke={COLORS.dark} strokeWidth="2" strokeLinecap="round"/>
            </svg>
          </button>

          {/* Admin panel */}
          {canManage && (
            <button
              className="icon-btn"
              onClick={() => setShowAdminPanel(true)}
              title={isAdmin ? "Admin Panel" : "Moderator Panel"}
              style={{ background: COLORS.surface, borderColor: COLORS.mid }}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                <path d="M12 2L3 7l9 5 9-5-9-5z" stroke={COLORS.accent} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                <path d="M3 17l9 5 9-5" stroke={COLORS.accent} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                <path d="M3 12l9 5 9-5" stroke={COLORS.accent} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </button>
          )}

          <div style={{ width: 1, height: 24, background: "#e2e8f0" }} />

          {/* User */}
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <Avatar src={user?.photoURL} name={user?.displayName} size={30} />
            <div style={{ lineHeight: 1.2 }}>
              <p style={{ fontSize: 12, fontWeight: 600, color: COLORS.dark, margin: 0, whiteSpace: "nowrap" }}>
                {user?.displayName?.split(" ")[0]}
              </p>
              <RoleBadge role={role} />
            </div>
          </div>

          <button
            onClick={logout}
            style={{
              fontSize: 12, fontWeight: 600, padding: "6px 12px",
              borderRadius: 8, border: "1px solid #e2e8f0",
              background: "white", color: COLORS.textMuted,
              cursor: "pointer", fontFamily: "inherit",
            }}
          >
            Logout
          </button>
        </div>
      </header>

      {/* ── BODY ── */}
      <div style={{ display: "flex", flex: 1, overflow: "hidden" }}>

        {/* ── LEFT SIDEBAR — filters ── */}
        <aside style={{
          width: sidebarOpen ? 220 : 0,
          minWidth: sidebarOpen ? 220 : 0,
          background: COLORS.white,
          borderRight: "1px solid #f1f5f9",
          display: "flex", flexDirection: "column",
          overflow: "hidden",
          transition: "width 0.2s ease, min-width 0.2s ease",
          flexShrink: 0,
        }}>
          <div style={{ padding: "20px 14px", flex: 1, overflowY: "auto" }}>
            {/* Sidebar toggle inside */}
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
              <p style={{ fontSize: 11, fontWeight: 700, color: COLORS.textMuted, letterSpacing: "0.08em", textTransform: "uppercase", margin: 0 }}>
                Filter by Type
              </p>
              <button className="icon-btn" style={{ width: 28, height: 28 }} onClick={() => setSidebarOpen(false)} title="Collapse">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none">
                  <path d="M15 18l-6-6 6-6" stroke={COLORS.dark} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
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
                  width: 8, height: 8, borderRadius: "50%",
                  background: filterType === t.value ? t.dot : "#cbd5e1",
                  flexShrink: 0,
                }} />
                {t.label}
              </button>
            ))}

            <div style={{ height: 1, background: "#f1f5f9", margin: "16px 4px" }} />

            <p style={{ fontSize: 11, fontWeight: 700, color: COLORS.textMuted, letterSpacing: "0.08em", textTransform: "uppercase", margin: "0 0 10px 4px" }}>
              Summary
            </p>
            {[
              { label: "Upcoming", value: events.filter(e => e.status === "upcoming").length, color: "#3b82f6" },
              { label: "Ongoing",  value: events.filter(e => e.status === "ongoing").length,  color: "#22c55e" },
              { label: "Past",     value: events.filter(e => e.status === "past").length,      color: "#94a3b8" },
            ].map(s => (
              <div key={s.label} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "5px 12px", borderRadius: 8, marginBottom: 2 }}>
                <span style={{ fontSize: 12, color: COLORS.textMuted }}>{s.label}</span>
                <span style={{ fontSize: 12, fontWeight: 700, color: s.color, background: s.color + "1a", padding: "1px 8px", borderRadius: 10 }}>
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
            <div style={{ padding: "10px 16px 0", flexShrink: 0 }}>
              <button className="icon-btn" onClick={() => setSidebarOpen(true)} title="Expand sidebar">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none">
                  <path d="M3 6h18M3 12h18M3 18h18" stroke={COLORS.dark} strokeWidth="2" strokeLinecap="round"/>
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
            width: 240, flexShrink: 0,
            background: COLORS.white,
            borderLeft: "1px solid #f1f5f9",
            display: "flex", flexDirection: "column",
            animation: "slideInRight 0.2s ease",
            overflowY: "auto",
          }}>
            <div style={{ padding: "16px 16px 0" }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
                <p style={{ fontSize: 11, fontWeight: 700, color: COLORS.textMuted, letterSpacing: "0.08em", textTransform: "uppercase", margin: 0 }}>
                  Members · {members.length}
                </p>
                <button onClick={() => setShowMemberSidebar(false)} style={{ background: "none", border: "none", cursor: "pointer", color: COLORS.textMuted, fontSize: 14 }}>✕</button>
              </div>
              {members.map(m => (
                <div key={m.id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 0", borderBottom: "1px solid #f8fafc" }}>
                  <Avatar src={m.photoURL} name={m.displayName} size={30} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p style={{ fontSize: 13, fontWeight: 600, color: COLORS.dark, margin: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {m.displayName}
                      {m.id === user?.uid && <span style={{ fontSize: 10, color: COLORS.textMuted, fontWeight: 400, marginLeft: 4 }}>you</span>}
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

      {/* Event Form modal */}
      {showForm && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.4)", zIndex: 200, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <div style={{
            background: COLORS.bg, borderRadius: 20, padding: 28,
            width: 460, maxWidth: "90vw", maxHeight: "90vh",
            overflowY: "auto", boxShadow: "0 24px 60px rgba(0,0,0,0.15)",
            animation: "popIn 0.2s ease", position: "relative",
          }}>
            {/* Close button on the form wrapper */}
            <button
              onClick={handleCloseForm}
              style={{
                position: "absolute", top: 14, right: 14,
                width: 30, height: 30, borderRadius: 8,
                border: "1px solid #e2e8f0", background: "#f8fafc",
                cursor: "pointer", fontSize: 16, color: COLORS.textMuted,
                display: "flex", alignItems: "center", justifyContent: "center",
                zIndex: 10, fontFamily: "inherit",
              }}
            >✕</button>
            <EventForm
              existingEvent={editingEvent}
              prefillDate={prefillDate}
              onClose={handleCloseForm}
            />
          </div>
        </div>
      )}

      {showShareModal && (
        <ShareModal inviteCode={activeCalendar?.inviteCode} onClose={() => setShowShareModal(false)} />
      )}

      {showAdminPanel && (
        <AdminPanel onClose={() => setShowAdminPanel(false)} />
      )}

      {/* Event detail modal */}
      {selectedEvent && (
        <EventDetailModal
          event={selectedEvent}
          onClose={() => setSelectedEvent(null)}
          onMarkDone={handleMarkDone}
          onDelete={handleDelete}
          onEdit={handleEdit}
        />
      )}

      {/* Empty day modal */}
      {dayModal && (
        <DayModal
          dateStr={dayModal}
          onClose={() => setDayModal(null)}
          onAddEvent={handleAddEventForDay}
        />
      )}
    </div>
  )
}

export default CalendarMain