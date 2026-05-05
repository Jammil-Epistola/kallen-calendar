import { useAuth } from "../context/AuthContext"
import { useCalendar } from "../context/CalendarContext"
import { deleteEvent, deleteRecurringEvents } from "../firebase/firestore"

const EVENT_COLORS = {
  exploratory: { bg: "#ede9fe", border: "#8b5cf6", dot: "#8b5cf6", label: "Exploratory Meeting" },
  alignment:   { bg: "#dbeafe", border: "#3b82f6", dot: "#3b82f6", label: "Alignment Meeting" },
  fdp:         { bg: "#ffedd5", border: "#f97316", dot: "#f97316", label: "FDP" },
  careerfair:  { bg: "#fef9c3", border: "#eab308", dot: "#eab308", label: "Career Fair" },
  internal:    { bg: "#dcfce7", border: "#22c55e", dot: "#22c55e", label: "Internal Meeting" },
}

function EventCard({ event, onEdit }) {
  const { user } = useAuth()
  const { activeCalendar, role } = useCalendar()

  const isPast      = event.status === "past"
  const isOngoing   = event.status === "ongoing"
  const isOwner     = event.createdBy === user.uid
  const isAdmin     = role === "admin"
  const isModerator = role === "moderator"
  const canModify   = isOwner || isAdmin || isModerator

  const colors = EVENT_COLORS[event.type] || EVENT_COLORS.internal

  async function handleDelete() {
    if (event.isRecurring || event.isRecurringInstance) {
      const choice = window.confirm(
        "Delete all future instances of this recurring event?\n\nOK = Delete all\nCancel = Delete this event only"
      )
      if (choice) {
        await deleteRecurringEvents(activeCalendar.id, event)
      } else {
        await deleteEvent(activeCalendar.id, event.id)
      }
    } else {
      const confirmed = window.confirm("Delete this event?")
      if (confirmed) await deleteEvent(activeCalendar.id, event.id)
    }
  }

  return (
    <div
      style={{
        background: isPast ? "#f8f8f8" : "white",
        border: `1px solid ${isPast ? "#e5e7eb" : colors.border}`,
        borderLeft: `4px solid ${isPast ? "#d1d5db" : colors.dot}`,
        borderRadius: 12,
        padding: "14px 16px",
        opacity: isPast ? 0.6 : 1,
        position: "relative",
        transition: "box-shadow 0.2s ease",
      }}
    >
      {/* Ongoing badge */}
      {isOngoing && (
        <div style={{
          position: "absolute", top: 12, right: 12,
          background: "#22c55e", color: "white",
          fontSize: 10, fontWeight: 700,
          padding: "2px 8px", borderRadius: 20,
          letterSpacing: "0.05em",
        }}>
          LIVE
        </div>
      )}

      {/* Type pill */}
      <div style={{
        display: "inline-flex", alignItems: "center", gap: 5,
        background: colors.bg, borderRadius: 20,
        padding: "3px 10px", marginBottom: 8,
        fontSize: 11, fontWeight: 600, color: colors.dot,
      }}>
        <div style={{ width: 6, height: 6, borderRadius: "50%", background: colors.dot }} />
        {colors.label}
      </div>

      {/* Title */}
      <h3 style={{
        fontSize: 15, fontWeight: 700,
        color: isPast ? "#9ca3af" : "#1e2a3a",
        margin: "0 0 6px 0",
      }}>
        {event.title}
        {event.isRecurring && (
          <span style={{ fontSize: 11, fontWeight: 500, color: "#9ca3af", marginLeft: 8 }}>
            ↻ {event.recurrence}
          </span>
        )}
      </h3>

      {/* Date & time */}
      <p style={{ fontSize: 13, color: "#64748b", margin: "0 0 8px 0" }}>
        📅 {event.date} &nbsp;·&nbsp; ⏰ {event.startTime} – {event.endTime}
      </p>

      {/* Description */}
      {event.description && (
        <p style={{ fontSize: 13, color: "#64748b", margin: "0 0 10px 0", lineHeight: 1.5 }}>
          {event.description}
        </p>
      )}

      {/* Creator */}
      <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 8 }}>
        {event.creatorPhoto && (
          <img
            src={event.creatorPhoto}
            alt={event.creatorName}
            style={{ width: 20, height: 20, borderRadius: "50%", objectFit: "cover" }}
          />
        )}
        <span style={{ fontSize: 12, color: "#94a3b8" }}>
          {event.creatorName}
        </span>
      </div>

      {/* Actions */}
      {canModify && !isPast && (
        <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
          {/* Only owner or admin can edit — moderator can only delete others' events */}
          {(isOwner || isAdmin) && (
            <button
              onClick={() => onEdit(event)}
              style={{
                fontSize: 12, fontWeight: 600,
                padding: "4px 12px", borderRadius: 8,
                border: "1px solid #e2e8f0",
                background: "white", color: "#475569",
                cursor: "pointer",
              }}
            >
              Edit
            </button>
          )}
          <button
            onClick={handleDelete}
            style={{
              fontSize: 12, fontWeight: 600,
              padding: "4px 12px", borderRadius: 8,
              border: "1px solid #fecaca",
              background: "#fff5f5", color: "#ef4444",
              cursor: "pointer",
            }}
          >
            Delete
          </button>
        </div>
      )}
    </div>
  )
}

export default EventCard