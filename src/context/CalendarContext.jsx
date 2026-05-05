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
      const userCalendars = await getUserCalendars(user.uid)
      setCalendars(userCalendars)
      // ✖ Do NOT auto-select the first calendar here.
      // The user must pick one from the Kallen dashboard, which
      // calls setActiveCalendar + navigate("/calendar") explicitly.
      setLoading(false)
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
    }}>
      {!loading && children}
    </CalendarContext.Provider>
  )
}

export function useCalendar() {
  return useContext(CalendarContext)
}