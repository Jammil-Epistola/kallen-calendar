import { lazy, Suspense } from "react"
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom"
import { AuthProvider, useAuth } from "./context/AuthContext"
import { CalendarProvider, useCalendar } from "./context/CalendarContext"

const Home = lazy(() => import("./pages/Home"))
const Kallen = lazy(() => import("./pages/Kallen"))
const CalendarMain = lazy(() => import("./pages/CalendarMain"))

function ProtectedRoute({ children }) {
  const { user } = useAuth()
  return user ? children : <Navigate to="/" />
}

function CalendarRoute() {
  const { activeCalendar, loading } = useCalendar()
  if (loading) return <div>Loading...</div>
  return activeCalendar ? <CalendarMain /> : <Navigate to="/dashboard" />
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <CalendarProvider>
          <Suspense fallback={<div>Loading...</div>}>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/dashboard" element={
                <ProtectedRoute><Kallen /></ProtectedRoute>
              } />
              <Route path="/calendar" element={
                <ProtectedRoute><CalendarRoute /></ProtectedRoute>
              } />
            </Routes>
          </Suspense>
        </CalendarProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}

export default App