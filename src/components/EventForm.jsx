import { useState, useEffect } from "react"
import { useAuth } from "../context/AuthContext"
import { useCalendar } from "../context/CalendarContext"
import { addEvent, updateEvent } from "../firebase/firestore"
import { createRecurringEvent } from "../firebase/recurringEvents"

const EVENT_TYPES = [
    { value: "exploratory", label: "Exploratory Meeting" },
    { value: "alignment", label: "Alignment Meeting" },
    { value: "fdp", label: "Faculty Development Program" },
    { value: "careerfair", label: "Career Fair" },
    { value: "internal", label: "Internal / Team Meeting" },
]

const RECURRENCE_OPTIONS = [
    { value: "daily", label: "Daily" },
    { value: "weekly", label: "Weekly" },
    { value: "monthly", label: "Monthly" },
]

function EventForm({ existingEvent = null, prefillDate = null, onClose }) {
    const { user } = useAuth()
    const { activeCalendar } = useCalendar()

    const [title, setTitle] = useState("")
    const [type, setType] = useState("exploratory")
    const [date, setDate] = useState("")
    const [startTime, setStartTime] = useState("")
    const [endTime, setEndTime] = useState("")
    const [description, setDescription] = useState("")
    const [isRecurring, setIsRecurring] = useState(false)
    const [recurrence, setRecurrence] = useState("weekly")
    const [error, setError] = useState("")
    const [loading, setLoading] = useState(false)

    // Prefill form if editing, or prefill date if coming from a calendar day click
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
        if (!date) return "Date is required"
        if (!startTime) return "Start time is required"
        if (!endTime) return "End time is required"
        if (startTime >= endTime) return "End time must be after start time"
        return null
    }

    async function handleSubmit() {
        const validationError = validate()
        if (validationError) return setError(validationError)

        setLoading(true)
        try {
            const eventData = {
                title,
                type,
                date,
                startTime,
                endTime,
                description,
                isRecurring,
                recurrence: isRecurring ? recurrence : null,
            }

            if (existingEvent) {
                // Editing — just update this single event
                await updateEvent(activeCalendar.id, existingEvent.id, eventData)
            } else if (isRecurring) {
                // New recurring event — generate all instances
                await createRecurringEvent(activeCalendar.id, user, eventData)
            } else {
                // New single event
                await addEvent(activeCalendar.id, user, eventData)
            }
            onClose()
        } catch (err) {
            setError(err.message)
        }
        setLoading(false)
    }

    return (
        <div>
            <h2>{existingEvent ? "Edit Event" : "Add Event"}</h2>

            <input
                type="text"
                placeholder="Event title"
                value={title}
                onChange={e => setTitle(e.target.value)}
            />

            <select value={type} onChange={e => setType(e.target.value)}>
                {EVENT_TYPES.map(t => (
                    <option key={t.value} value={t.value}>{t.label}</option>
                ))}
            </select>

            <input
                type="date"
                value={date}
                onChange={e => setDate(e.target.value)}
            />

            <input
                type="time"
                value={startTime}
                onChange={e => setStartTime(e.target.value)}
            />

            <input
                type="time"
                value={endTime}
                onChange={e => setEndTime(e.target.value)}
            />

            <textarea
                placeholder="Description (optional)"
                value={description}
                onChange={e => setDescription(e.target.value)}
            />

            <label>
                <input
                    type="checkbox"
                    checked={isRecurring}
                    onChange={e => setIsRecurring(e.target.checked)}
                />
                Recurring Event
            </label>

            {isRecurring && (
                <select value={recurrence} onChange={e => setRecurrence(e.target.value)}>
                    {RECURRENCE_OPTIONS.map(r => (
                        <option key={r.value} value={r.value}>{r.label}</option>
                    ))}
                </select>
            )}

            {error && <p>{error}</p>}

            <button onClick={handleSubmit} disabled={loading}>
                {loading ? "Saving..." : existingEvent ? "Save Changes" : "Add Event"}
            </button>
            <button onClick={onClose}>Cancel</button>
        </div>
    )
}

export default EventForm