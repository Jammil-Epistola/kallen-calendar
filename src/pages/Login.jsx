import { useAuth } from "../context/AuthContext"
import { useNavigate } from "react-router-dom"
import { useEffect } from "react"

function Login() {
  const { user, loginWithGoogle } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    if (user) navigate("/calendar")
  }, [user])

  return (
    <div>
      <h1>Kallen Calendar</h1>
      <button onClick={loginWithGoogle}>Sign in with Google</button>
    </div>
  )
}

export default Login