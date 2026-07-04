import { useState, useEffect } from "react"
import { useAuth } from "../context/AuthContext"
import { useCalendar } from "../context/CalendarContext"
import { addEvent, updateEvent } from "../firebase/firestore"
import { createRecurringEvent } from "../firebase/recurringEvents"
import { EVENT_TYPES } from "../constants"

const RECURRENCE_OPTIONS = [
  { value: "daily",   label: "Daily"   },
  { value: "weekly",  label: "Weekly"  },
  { value: "monthly", label: "Monthly" },
]

const COLORS = {
  accent:    "#C37224",
  dark:      "#1C1A17",
  textMuted: "#7A6A5A",
  border:    "#FFD7B5",
  bg:        "#FDF6EE",
  surface:   "#FFF9F4",
  error:     "#DC2626",
  errorBg:   "#FEF2F2",
  errorBorder: "#FECACA",
}

// ─── Shared label style ───────────────────────────────────────────
function FieldLabel({ children }) {
  return (
    <label style={{
      display: "block",
      fontSize: 13,
      fontWeight: 600,
      color: "#8a4a1a",
      marginBottom: 6,
    }}>
      {children}
    </label>
  )
}

// ─── Shared input style ───────────────────────────────────────────
const inputStyle = {
  width: "100%",
  padding: "10px 14px",
  borderRadius: 10,
  border: `1.5px solid ${COLORS.border}`,
  background: COLORS.surface,
  fontSize: 14,
  color: COLORS.dark,
  outline: "none",
  transition: "border-color 0.15s",
  boxSizing: "border-box",
  fontFamily: "inherit",
}

function StyledInput({ ...props }) {
  return (
    <input
      {...props}
      style={inputStyle}
      onFocus={e => (e.target.style.borderColor = COLORS.accent)}
      onBlur={e  => (e.target.style.borderColor = COLORS.border)}
    />
  )
}

function StyledSelect({ children, ...props }) {
  return (
    <select
      {...props}
      style={{ ...inputStyle, cursor: "pointer", appearance: "none" }}
      onFocus={e => (e.target.style.borderColor = COLORS.accent)}
      onBlur={e  => (e.target.style.borderColor = COLORS.border)}
    >
      {children}
    </select>
  )
}

function StyledTextarea({ ...props }) {
  return (
    <textarea
      {...props}
      style={{
        ...inputStyle,
        resize: "vertical",
        minHeight: 80,
        lineHeight: 1.5,
      }}
      onFocus={e => (e.target.style.borderColor = COLORS.accent)}
      onBlur={e  => (e.target.style.borderColor = COLORS.border)}
    />
  )
}

// ─── EventForm ────────────────────────────────────────────────────
function EventForm({ existingEvent = null, prefillDate = null, onClose }) {
  const { user } = useAuth()
  const { activeCalendar } = useCalendar()

  const [title, setTitle]           = useState("")
  const [type, setType]             = useState("exploratory")
  const [date, setDate]             = useState("")
  const [startTime, setStartTime]   = useState("")
  const [endTime, setEndTime]       = useState("")
  const [description, setDescription] = useState("")
  const [isRecurring, setIsRecurring] = useState(false)
  const [recurrence, setRecurrence] = useState("weekly")
  const [error, setError]           = useState("")
  const [loading, setLoading]       = useState(false)

  useEffect(() => {
    if (existingEvent) {
      setTitle(existingEvent.title)
      setType(existingEvent.type)
      setDate(existingEvent.date)
      setStartTime(existingEvent.startTime)
      setEndTime(existingEvent.endTime)
      setDescription(existingEvent.description || "")
      setIsRecurring(existingEvent.isRecurring)
      setRecurrence(existingEvent.recurrence || "weekly")
    } else if (prefillDate) {
      setDate(prefillDate)
    }
  }, [existingEvent, prefillDate])

  function validate() {
    if (!title.trim()) return "Title is required"
    if (!date)         return "Date is required"
    if (!startTime)    return "Start time is required"
    if (!endTime)      return "End time is required"
    if (startTime >= endTime) return "End time must be after start time"
    return null
  }

  async function handleSubmit() {
    const validationError = validate()
    if (validationError) return setError(validationError)

    setLoading(true)
    try {
      const eventData = {
        title, type, date, startTime, endTime, description,
        isRecurring,
        recurrence: isRecurring ? recurrence : null,
      }

      if (existingEvent) {
        await updateEvent(activeCalendar.id, existingEvent.id, eventData)
      } else if (isRecurring) {
        await createRecurringEvent(activeCalendar.id, user, eventData)
      } else {
        await addEvent(activeCalendar.id, user, eventData)
      }
      onClose()
    } catch (err) {
      setError(err.message)
    }
    setLoading(false)
  }

  // EVENT_TYPES from constants includes "all" — exclude it from the form
  const formEventTypes = EVENT_TYPES.filter(t => t.value !== "all")

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>

      {/* Title */}
      <div>
        <FieldLabel>Event Title *</FieldLabel>
        <StyledInput
          type="text"
          placeholder="e.g. Team Alignment Meeting"
          value={title}
          onChange={e => setTitle(e.target.value)}
        />
      </div>

      {/* Event Type */}
      <div>
        <FieldLabel>Event Type</FieldLabel>
        <StyledSelect value={type} onChange={e => setType(e.target.value)}>
          {formEventTypes.map(t => (
            <option key={t.value} value={t.value}>{t.label}</option>
          ))}
        </StyledSelect>
      </div>

      {/* Date */}
      <div>
        <FieldLabel>Date *</FieldLabel>
        <StyledInput
          type="date"
          value={date}
          onChange={e => setDate(e.target.value)}
        />
      </div>

      {/* Time row */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
        <div>
          <FieldLabel>Start Time *</FieldLabel>
          <StyledInput
            type="time"
            value={startTime}
            onChange={e => setStartTime(e.target.value)}
          />
        </div>
        <div>
          <FieldLabel>End Time *</FieldLabel>
          <StyledInput
            type="time"
            value={endTime}
            onChange={e => setEndTime(e.target.value)}
          />
        </div>
      </div>

      {/* Description */}
      <div>
        <FieldLabel>Description (optional)</FieldLabel>
        <StyledTextarea
          placeholder="Add details about this event..."
          value={description}
          onChange={e => setDescription(e.target.value)}
        />
      </div>

      {/* Recurring toggle */}
      <div style={{
        display: "flex", alignItems: "center", gap: 10,
        padding: "12px 14px",
        background: isRecurring ? "#FFF5EC" : COLORS.bg,
        borderRadius: 10,
        border: `1.5px solid ${isRecurring ? COLORS.border : "transparent"}`,
        transition: "all 0.15s",
        cursor: "pointer",
      }}
        onClick={() => setIsRecurring(p => !p)}
      >
        {/* Custom checkbox */}
        <div style={{
          width: 18, height: 18, borderRadius: 5, flexShrink: 0,
          border: `2px solid ${isRecurring ? COLORS.accent : "#D9D7D3"}`,
          background: isRecurring ? COLORS.accent : "white",
          display: "flex", alignItems: "center", justifyContent: "center",
          transition: "all 0.15s",
        }}>
          {isRecurring && (
            <svg width="10" height="10" viewBox="0 0 12 12" fill="none">
              <path d="M2 6l3 3 5-5" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          )}
        </div>
        <div>
          <p style={{ fontSize: 14, fontWeight: 600, color: COLORS.dark, margin: 0 }}>Recurring Event</p>
          <p style={{ fontSize: 12, color: COLORS.textMuted, margin: 0 }}>Repeat this event on a schedule</p>
        </div>
      </div>

      {/* Recurrence frequency */}
      {isRecurring && (
        <div>
          <FieldLabel>Repeat Every</FieldLabel>
          <StyledSelect value={recurrence} onChange={e => setRecurrence(e.target.value)}>
            {RECURRENCE_OPTIONS.map(r => (
              <option key={r.value} value={r.value}>{r.label}</option>
            ))}
          </StyledSelect>
        </div>
      )}

      {/* Error */}
      {error && (
        <div style={{
          padding: "10px 14px",
          borderRadius: 10,
          background: COLORS.errorBg,
          border: `1px solid ${COLORS.errorBorder}`,
          fontSize: 13,
          color: COLORS.error,
        }}>
          {error}
        </div>
      )}

      {/* Actions */}
      <div style={{ display: "flex", gap: 10, marginTop: 4 }}>
        <button
          onClick={onClose}
          style={{
            flex: 1, padding: "11px", borderRadius: 11,
            border: `1.5px solid ${COLORS.border}`, background: "transparent",
            fontSize: 14, fontWeight: 600, color: "#a0623a",
            cursor: "pointer", fontFamily: "inherit",
          }}
        >
          Cancel
        </button>
        <button
          onClick={handleSubmit}
          disabled={loading}
          style={{
            flex: 2, padding: "11px", borderRadius: 11,
            border: "none",
            background: loading ? "#FFB38A" : COLORS.accent,
            fontSize: 14, fontWeight: 700, color: "white",
            cursor: loading ? "not-allowed" : "pointer",
            fontFamily: "inherit",
            transition: "background 0.15s",
          }}
        >
          {loading ? "Saving…" : existingEvent ? "Save Changes" : "Add Event"}
        </button>
      </div>
    </div>
  )
}

export default EventForm