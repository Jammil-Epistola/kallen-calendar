import { createContext, useContext, useEffect, useState } from "react"
import { useAuth } from "./AuthContext"
import { getUserCalendars, getMemberRole } from "../firebase/firestore"

const CalendarContext = createContext()

export function CalendarProvider({ children }) {
  const { user } = useAuth()
  const [calendars, setCalendars] = useState([])
  const [activeCalendar, setActiveCalendar] = useState(null)
  const [role, setRole] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!user) {
      setCalendars([])
      setActiveCalendar(null)
      setRole(null)
      setLoading(false)
      return
    }
    
    async function fetchCalendars() {
      try {
        console.log("🔍 Fetching calendars for user:", user.uid)
        const userCalendars = await getUserCalendars(user.uid)
        console.log("✅ Calendars fetched:", userCalendars)
        setCalendars(userCalendars)
      } catch (err) {
        console.error("❌ getUserCalendars failed:", err.code, err.message)
      } finally {
        setLoading(false)
      }
    }
    fetchCalendars()
  }, [user])

  // When activeCalendar changes (e.g. user switches calendars), re-fetch role
  useEffect(() => {
    if (!user || !activeCalendar) return
    async function refreshRole() {
      const memberRole = await getMemberRole(activeCalendar.id, user.uid)
      setRole(memberRole)
    }
    refreshRole()
  }, [activeCalendar?.id])

  return (
    <CalendarContext.Provider value={{
      calendars,
      activeCalendar,
      setActiveCalendar,
      role,
      setRole,
      loading,
      setCalendars,
    }}>
      {!loading && children}
    </CalendarContext.Provider>
  )
}

export function useCalendar() {
  return useContext(CalendarContext)
}