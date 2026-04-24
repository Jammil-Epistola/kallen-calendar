import { db } from "./firebase"
import {
  collection,
  doc,
  setDoc,
  addDoc,
  getDoc,
  getDocs,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  serverTimestamp
} from "firebase/firestore"

// ==================
// CALENDAR FUNCTIONS
// ==================

// Create a new calendar (called by Admin)
export async function createCalendar(user, calendarName, description = "") {
  const inviteCode = Math.random().toString(36).substring(2, 8).toUpperCase()
  const calendarRef = doc(collection(db, "calendars"))

  await setDoc(calendarRef, {
    name: calendarName,
    description,
    createdBy: user.uid,
    inviteCode,
    createdAt: serverTimestamp()
  })

  // Add creator as admin member
  await setDoc(doc(db, "calendars", calendarRef.id, "members", user.uid), {
    displayName: user.displayName,
    email: user.email,
    photoURL: user.photoURL,
    role: "admin",
    joinedAt: serverTimestamp()
  })

  return calendarRef.id
}

// Get calendar by invite code
export async function getCalendarByInviteCode(inviteCode) {
  const snapshot = await getDocs(collection(db, "calendars"))
  const match = snapshot.docs.find(doc => doc.data().inviteCode === inviteCode)
  return match ? { id: match.id, ...match.data() } : null
}

// Join a calendar via invite code
export async function joinCalendar(user, inviteCode) {
  const calendar = await getCalendarByInviteCode(inviteCode)
  if (!calendar) throw new Error("Invalid invite code")

  await setDoc(doc(db, "calendars", calendar.id, "members", user.uid), {
    displayName: user.displayName,
    email: user.email,
    photoURL: user.photoURL,
    role: "member",
    joinedAt: serverTimestamp()
  })

  return calendar.id
}

// Get user's role in a calendar
export async function getMemberRole(calendarId, userId) {
  const memberDoc = await getDoc(doc(db, "calendars", calendarId, "members", userId))
  return memberDoc.exists() ? memberDoc.data().role : null
}

// ==================
// EVENT FUNCTIONS
// ==================

// Add a new event
export async function addEvent(calendarId, user, eventData) {
  const eventsRef = collection(db, "calendars", calendarId, "events")
  await addDoc(eventsRef, {
    ...eventData,
    createdBy: user.uid,
    creatorName: user.displayName,
    creatorPhoto: user.photoURL,
    status: "upcoming",
    createdAt: serverTimestamp()
  })
}

// Edit an event (member can only edit their own, admin can edit any)
export async function updateEvent(calendarId, eventId, updatedData) {
  const eventRef = doc(db, "calendars", calendarId, "events", eventId)
  await updateDoc(eventRef, updatedData)
}

// Delete an event
export async function deleteEvent(calendarId, eventId) {
  await deleteDoc(doc(db, "calendars", calendarId, "events", eventId))
}

// Real-time listener for all events in a calendar
export function listenToEvents(calendarId, callback) {
  const eventsRef = collection(db, "calendars", calendarId, "events")
  const q = query(eventsRef)
  return onSnapshot(q, (snapshot) => {
    const events = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }))
    callback(events)
  })
}

// Update event statuses (upcoming → ongoing → past)
export async function updateEventStatuses(calendarId) {
  const now = new Date()
  const snapshot = await getDocs(collection(db, "calendars", calendarId, "events"))

  snapshot.docs.forEach(async (docSnap) => {
    const event = docSnap.data()
    const eventDate = event.date.toDate()
    const start = new Date(`${eventDate.toDateString()} ${event.startTime}`)
    const end = new Date(`${eventDate.toDateString()} ${event.endTime}`)

    let newStatus = "upcoming"
    if (now >= start && now <= end) newStatus = "ongoing"
    else if (now > end) newStatus = "past"

    if (event.status !== newStatus) {
      await updateDoc(doc(db, "calendars", calendarId, "events", docSnap.id), {
        status: newStatus
      })
    }
  })
}

// ==================
// MEMBER FUNCTIONS
// ==================

// Get all members of a calendar
export function listenToMembers(calendarId, callback) {
  const membersRef = collection(db, "calendars", calendarId, "members")
  return onSnapshot(membersRef, (snapshot) => {
    const members = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }))
    callback(members)
  })
}

// Remove a member from a calendar (admin only)
export async function removeMember(calendarId, userId) {
  await deleteDoc(doc(db, "calendars", calendarId, "members", userId))
}

// Check if user is already a member of a calendar
export async function isMember(calendarId, userId) {
  const memberDoc = await getDoc(doc(db, "calendars", calendarId, "members", userId))
  return memberDoc.exists()
}

// Get all calendars a user is a member of
export async function getUserCalendars(userId) {
  const snapshot = await getDocs(collection(db, "calendars"))
  const userCalendars = []

  for (const calendarDoc of snapshot.docs) {
    const memberDoc = await getDoc(
      doc(db, "calendars", calendarDoc.id, "members", userId)
    )
    if (memberDoc.exists()) {
      userCalendars.push({ id: calendarDoc.id, ...calendarDoc.data() })
    }
  }

  return userCalendars
}

// Update calendar settings (admin only)
export async function updateCalendarSettings(calendarId, updates) {
  await updateDoc(doc(db, "calendars", calendarId), updates)
}

// Regenerate invite code (admin only)
export async function regenerateInviteCode(calendarId) {
  const newCode = Math.random().toString(36).substring(2, 8).toUpperCase()
  await updateDoc(doc(db, "calendars", calendarId), {
    inviteCode: newCode
  })
  return newCode
}