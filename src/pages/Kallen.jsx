import { useAuth } from "../context/AuthContext"

function Kallen() {
  const { user, logout } = useAuth()

  return (
    <div>
      <p>Welcome, {user?.displayName}</p>
      <button onClick={logout}>Logout</button>
    </div>
  )
}

export default Kallen