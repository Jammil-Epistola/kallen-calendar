import { addEvent } from "./firestore"

// Generate future dates based on recurrence type
function generateRecurringDates(startDate, recurrence, count = 12) {
  const dates = []
  const base = new Date(startDate)

  for (let i = 1; i <= count; i++) {
    const next = new Date(base)

    if (recurrence === "daily") {
      next.setDate(base.getDate() + i)
    } else if (recurrence === "weekly") {
      next.setDate(base.getDate() + i * 7)
    } else if (recurrence === "monthly") {
      next.setMonth(base.getMonth() + i)
    }

    // Format as YYYY-MM-DD to match our date field
    const formatted = next.toISOString().split("T")[0]
    dates.push(formatted)
  }

  return dates
}

// Create a recurring event and all its instances
export async function createRecurringEvent(calendarId, user, eventData) {
  // Create the original event first
  await addEvent(calendarId, user, {
    ...eventData,
    isRecurringParent: true,
  })

  // Generate and create all future instances
  const futureDates = generateRecurringDates(eventData.date, eventData.recurrence)

  for (const date of futureDates) {
    await addEvent(calendarId, user, {
      ...eventData,
      date,
      isRecurringParent: false,
      isRecurringInstance: true,
    })
  }
}