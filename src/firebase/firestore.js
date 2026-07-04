import { db } from "./firebase"
import {
  collection,
  collectionGroup,
  doc,
  setDoc,
  addDoc,
  getDoc,
  getDocs,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  where,
  serverTimestamp
} from "firebase/firestore"

// ==================
// CALENDAR FUNCTIONS
// ==================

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

  await setDoc(doc(db, "calendars", calendarRef.id, "members", user.uid), {
    uid: user.uid,
    displayName: user.displayName,
    email: user.email,
    photoURL: user.photoURL,
    role: "admin",
    joinedAt: serverTimestamp()
  })

  return { id: calendarRef.id, inviteCode }
}

export async function deleteCalendar(calendarId) {
  await deleteDoc(doc(db, "calendars", calendarId))
}

export async function getCalendarByInviteCode(inviteCode) {
  const snapshot = await getDocs(collection(db, "calendars"))
  const match = snapshot.docs.find(doc => doc.data().inviteCode === inviteCode)
  return match ? { id: match.id, ...match.data() } : null
}

// Instead of immediately joining, submit a join request
export async function requestToJoin(user, inviteCode) {
  const calendar = await getCalendarByInviteCode(inviteCode)
  if (!calendar) throw new Error("Invalid invite code")

  // Check if already a member
  const memberDoc = await getDoc(doc(db, "calendars", calendar.id, "members", user.uid))
  if (memberDoc.exists()) throw new Error("You are already a member of this calendar")

  // Check if request already pending
  const existingRequest = await getDoc(
    doc(db, "calendars", calendar.id, "joinRequests", user.uid)
  )
  if (existingRequest.exists()) throw new Error("You already have a pending request")

  await setDoc(doc(db, "calendars", calendar.id, "joinRequests", user.uid), {
    displayName: user.displayName,
    email: user.email,
    photoURL: user.photoURL,
    requestedAt: serverTimestamp(),
    status: "pending"
  })

  return calendar.id
}

// Legacy direct join — kept for backward compat, used internally by approveJoinRequest
export async function joinCalendar(user, inviteCode) {
  const calendar = await getCalendarByInviteCode(inviteCode)
  if (!calendar) throw new Error("Invalid invite code")

  await setDoc(doc(db, "calendars", calendar.id, "members", user.uid), {
    uid: user.uid,
    displayName: user.displayName,
    email: user.email,
    photoURL: user.photoURL,
    role: "member",
    joinedAt: serverTimestamp()
  })

  return calendar.id
}

export async function getMemberRole(calendarId, userId) {
  const memberDoc = await getDoc(doc(db, "calendars", calendarId, "members", userId))
  return memberDoc.exists() ? memberDoc.data().role : null
}

// ========================
// JOIN REQUEST FUNCTIONS
// ========================

// Real-time listener for pending join requests (admin + moderator)
export function listenToJoinRequests(calendarId, callback) {
  const requestsRef = collection(db, "calendars", calendarId, "joinRequests")
  const q = query(requestsRef, where("status", "==", "pending"))
  return onSnapshot(
    q,
    (snapshot) => {
      const requests = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }))
      callback(requests)
    },
    (error) => {
      console.warn("⚠️ listenToJoinRequests error:", error.code)
    }
  )
}

// Approve a join request — adds them as member, removes request
export async function approveJoinRequest(calendarId, requestId, requestData) {
  await setDoc(doc(db, "calendars", calendarId, "members", requestId), {
    uid: requestId,
    displayName: requestData.displayName,
    email: requestData.email,
    photoURL: requestData.photoURL,
    role: "member",
    joinedAt: serverTimestamp()
  })
  await deleteDoc(doc(db, "calendars", calendarId, "joinRequests", requestId))
}

// Deny a join request — just removes the request
export async function denyJoinRequest(calendarId, requestId) {
  await deleteDoc(doc(db, "calendars", calendarId, "joinRequests", requestId))
}

// ==================
// EVENT FUNCTIONS
// ==================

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

export async function updateEvent(calendarId, eventId, updatedData) {
  const eventRef = doc(db, "calendars", calendarId, "events", eventId)
  await updateDoc(eventRef, updatedData)
}

export async function deleteEvent(calendarId, eventId) {
  await deleteDoc(doc(db, "calendars", calendarId, "events", eventId))
}

export function listenToEvents(calendarId, callback) {
  const eventsRef = collection(db, "calendars", calendarId, "events")
  return onSnapshot(
    query(eventsRef),
    (snapshot) => {
      const events = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }))
      callback(events)
    },
    (error) => {
      console.warn("⚠️ listenToEvents error:", error.code)
    }
  )
}

export async function updateEventStatuses(calendarId) {
  const now = new Date()
  const snapshot = await getDocs(collection(db, "calendars", calendarId, "events"))

  snapshot.docs.forEach(async (docSnap) => {
    const event = docSnap.data()
    const eventDate = new Date(event.date)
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

export async function deleteRecurringEvents(calendarId, event) {
  const eventsRef = collection(db, "calendars", calendarId, "events")
  const q = query(
    eventsRef,
    where("title", "==", event.title),
    where("createdBy", "==", event.createdBy),
    where("isRecurring", "==", true)
  )
  const snapshot = await getDocs(q)
  const deletePromises = snapshot.docs
    .filter(doc => doc.data().date >= event.date)
    .map(doc => deleteDoc(doc.ref))
  await Promise.all(deletePromises)
}

// ==================
// MEMBER FUNCTIONS
// ==================

export function listenToMembers(calendarId, callback) {
  const membersRef = collection(db, "calendars", calendarId, "members")
  return onSnapshot(
    membersRef,
    (snapshot) => {
      const members = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }))
      callback(members)
    },
    (error) => {
      console.warn("⚠️ listenToMembers error:", error.code)
    }
  )
}
export async function removeMember(calendarId, userId) {
  await deleteDoc(doc(db, "calendars", calendarId, "members", userId))
}

// Update a member's role (admin only — promote to moderator or demote back)
export async function updateMemberRole(calendarId, userId, newRole) {
  await updateDoc(doc(db, "calendars", calendarId, "members", userId), {
    role: newRole
  })
}

export async function isMember(calendarId, userId) {
  const memberDoc = await getDoc(doc(db, "calendars", calendarId, "members", userId))
  return memberDoc.exists()
}

export async function getUserCalendars(userId) {
  console.log("📂 Querying calendars for uid:", userId)

  const createdQuery = query(
    collection(db, "calendars"),
    where("createdBy", "==", userId)
  )
  const createdSnapshot = await getDocs(createdQuery)
  console.log("📄 Created calendars found:", createdSnapshot.docs.length)

  return createdSnapshot.docs.map(d => ({ id: d.id, ...d.data() }))
}

export async function updateCalendarSettings(calendarId, updates) {
  await updateDoc(doc(db, "calendars", calendarId), updates)
}

export async function regenerateInviteCode(calendarId) {
  const newCode = Math.random().toString(36).substring(2, 8).toUpperCase()
  await updateDoc(doc(db, "calendars", calendarId), { inviteCode: newCode })
  return newCode
}