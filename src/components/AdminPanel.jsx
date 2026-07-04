import { useState, useEffect } from "react"
import { useNavigate } from "react-router-dom"
import { useAuth } from "../context/AuthContext"
import { useCalendar } from "../context/CalendarContext"
import {
  listenToMembers,
  listenToJoinRequests,
  approveJoinRequest,
  denyJoinRequest,
  removeMember,
  updateMemberRole,
  updateCalendarSettings,
  regenerateInviteCode,
  deleteCalendar
} from "../firebase/firestore"
import { RoleBadge } from "./Badges"
import Avatar from "./Avatars"
import Modal from "./modals/Modal"

const COLORS = {
  bg: "#F9F6EE",
  surface: "#FFD7B5",
  mid: "#FFB38A",
  primary: "#FF9248",
  accent: "#F28C28",
  dark: "#1e2a3a",
  textMuted: "#64748b",
}

function SectionTitle({ children }) {
  return (
    <h3 style={{
      fontSize: 12, fontWeight: 700,
      color: COLORS.textMuted, letterSpacing: "0.08em",
      textTransform: "uppercase", margin: "0 0 14px 0",
    }}>
      {children}
    </h3>
  )
}

function AdminPanel({ onClose }) {
  const { user } = useAuth()
  const { activeCalendar, setActiveCalendar, setCalendars, role } = useCalendar()
  const navigate = useNavigate()

  const isAdmin = role === "admin"
  const isModerator = role === "moderator"

  const [tab, setTab] = useState("requests") // "requests" | "members" | "settings"
  const [members, setMembers] = useState([])
  const [requests, setRequests] = useState([])
  const [calendarName, setCalendarName] = useState(activeCalendar?.name || "")
  const [description, setDescription] = useState(activeCalendar?.description || "")
  const [inviteCode, setInviteCode] = useState(activeCalendar?.inviteCode || "")
  const [copied, setCopied] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState("")
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)

  useEffect(() => {
    if (!activeCalendar) return
    const unsubMembers = listenToMembers(activeCalendar.id, setMembers)
    const unsubRequests = listenToJoinRequests(activeCalendar.id, setRequests)
    return () => { unsubMembers(); unsubRequests() }
  }, [activeCalendar])

  // Auto-switch to requests tab if there are pending ones
  useEffect(() => {
    if (requests.length > 0) setTab("requests")
  }, [requests.length])

  async function handleApprove(req) {
    await approveJoinRequest(activeCalendar.id, req.id, req)
    setSuccess(`${req.displayName} has been approved.`)
    setTimeout(() => setSuccess(""), 3000)
  }

  async function handleDeny(req) {
    await denyJoinRequest(activeCalendar.id, req.id)
  }

  async function handleRemoveMember(memberId, name) {
    if (memberId === user.uid) return setError("You cannot remove yourself.")
    const confirmed = window.confirm(`Remove ${name} from the calendar?`)
    if (!confirmed) return
    await removeMember(activeCalendar.id, memberId)
  }

  async function handleRoleChange(memberId, currentRole, name) {
    if (!isAdmin) return
    const newRole = currentRole === "moderator" ? "member" : "moderator"
    const action = newRole === "moderator" ? "promote to Moderator" : "demote to Member"
    const confirmed = window.confirm(`${action} ${name}?`)
    if (!confirmed) return
    await updateMemberRole(activeCalendar.id, memberId, newRole)
  }

  async function handleUpdateSettings() {
    if (!calendarName.trim()) return setError("Calendar name is required.")
    setLoading(true)
    setError("")
    try {
      await updateCalendarSettings(activeCalendar.id, { name: calendarName, description })
      setActiveCalendar(prev => ({ ...prev, name: calendarName, description }))
      setSuccess("Settings saved.")
      setTimeout(() => setSuccess(""), 3000)
    } catch (err) {
      setError(err.message)
    }
    setLoading(false)
  }

  async function handleRegenerateCode() {
    const confirmed = window.confirm("Regenerate invite code? The old code will stop working.")
    if (!confirmed) return
    const newCode = await regenerateInviteCode(activeCalendar.id)
    setInviteCode(newCode)
    setActiveCalendar(prev => ({ ...prev, inviteCode: newCode }))
  }

  function handleCopyCode() {
    navigator.clipboard.writeText(inviteCode)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  async function handleDeleteCalendar() {
    setLoading(true)
    try {
      console.log("🗑️ Deleting calendar:", activeCalendar.id)
      await deleteCalendar(activeCalendar.id)
      console.log("✅ Deleted, navigating...")
      setCalendars(prev => prev.filter(c => c.id !== activeCalendar.id))  // ← remove from list
      setActiveCalendar(null)
      navigate("/dashboard")
    } catch (err) {
      console.error("❌ Delete failed:", err.code, err.message)
      setError("Failed to delete calendar: " + err.message)
      setLoading(false)
    }
  }

  const tabs = [
    { id: "requests", label: "Requests", count: requests.length },
    { id: "members", label: "Members", count: null },
    ...(isAdmin ? [{ id: "settings", label: "Settings", count: null }] : []),
  ]

  return (
    // Backdrop
    <div
      onClick={onClose}
      style={{
        position: "fixed", inset: 0,
        background: "rgba(0,0,0,0.35)",
        zIndex: 200,
        display: "flex", justifyContent: "flex-end",
      }}
    >
      {/* Drawer */}
      <div
        onClick={e => e.stopPropagation()}
        style={{
          width: 420, height: "100%",
          background: COLORS.bg,
          display: "flex", flexDirection: "column",
          boxShadow: "-4px 0 24px rgba(0,0,0,0.12)",
          animation: "slideInRight 0.25s ease",
        }}
      >
        <style>{`
          @keyframes slideInRight {
            from { transform: translateX(100%); }
            to   { transform: translateX(0); }
          }
          .panel-tab {
            padding: 10px 16px;
            font-size: 13px;
            font-weight: 600;
            border: none;
            background: transparent;
            cursor: pointer;
            border-bottom: 2px solid transparent;
            color: #94a3b8;
            transition: all 0.15s ease;
            position: relative;
          }
          .panel-tab.active {
            color: ${COLORS.accent};
            border-bottom-color: ${COLORS.accent};
          }
          .panel-tab:hover:not(.active) { color: ${COLORS.dark}; }

          .member-row {
            display: flex;
            align-items: center;
            gap: 10px;
            padding: 10px 0;
            border-bottom: 1px solid #f1f5f9;
          }
          .member-row:last-child { border-bottom: none; }

          .action-btn {
            font-size: 11px;
            font-weight: 600;
            padding: 4px 10px;
            border-radius: 8px;
            cursor: pointer;
            border: 1px solid;
            transition: opacity 0.15s;
          }
          .action-btn:hover { opacity: 0.75; }

          .input-field {
            width: 100%;
            padding: 10px 12px;
            border: 1px solid #e2e8f0;
            border-radius: 10px;
            font-size: 14px;
            background: white;
            color: ${COLORS.dark};
            outline: none;
            font-family: inherit;
            box-sizing: border-box;
            transition: border-color 0.15s;
          }
          .input-field:focus { border-color: ${COLORS.accent}; }

          .btn-accent {
            background: ${COLORS.accent};
            color: white;
            border: none;
            padding: 10px 20px;
            border-radius: 10px;
            font-size: 14px;
            font-weight: 600;
            cursor: pointer;
            font-family: inherit;
            transition: background 0.15s;
          }
          .btn-accent:hover { background: #e07e20; }
          .btn-accent:disabled { opacity: 0.6; cursor: not-allowed; }

          .btn-ghost {
            background: white;
            color: ${COLORS.dark};
            border: 1px solid #e2e8f0;
            padding: 10px 20px;
            border-radius: 10px;
            font-size: 14px;
            font-weight: 600;
            cursor: pointer;
            font-family: inherit;
            transition: background 0.15s;
          }
          .btn-ghost:hover { background: #f8fafc; }
        `}</style>

        {/* Header */}
        <div style={{
          padding: "20px 24px 0",
          borderBottom: "1px solid #f1f5f9",
        }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
            <div>
              <h2 style={{ fontSize: 18, fontWeight: 700, color: COLORS.dark, margin: 0 }}>
                {isAdmin ? "Admin Panel" : "Moderator Panel"}
              </h2>
              <p style={{ fontSize: 12, color: COLORS.textMuted, margin: "2px 0 0" }}>
                {activeCalendar?.name}
              </p>
            </div>
            <button
              onClick={onClose}
              style={{
                width: 32, height: 32, borderRadius: "50%",
                border: "1px solid #e2e8f0",
                background: "white", cursor: "pointer",
                display: "flex", alignItems: "center", justifyContent: "center",
                fontSize: 16, color: COLORS.textMuted,
              }}
            >
              ✕
            </button>
          </div>

          {/* Tabs */}
          <div style={{ display: "flex", gap: 0 }}>
            {tabs.map(t => (
              <button
                key={t.id}
                className={`panel-tab ${tab === t.id ? "active" : ""}`}
                onClick={() => setTab(t.id)}
              >
                {t.label}
                {t.count > 0 && (
                  <span style={{
                    marginLeft: 6,
                    background: COLORS.accent, color: "white",
                    fontSize: 10, fontWeight: 700,
                    padding: "1px 6px", borderRadius: 10,
                  }}>
                    {t.count}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Toast messages */}
        {(error || success) && (
          <div style={{
            margin: "12px 24px 0",
            padding: "10px 14px",
            borderRadius: 10,
            background: error ? "#fff5f5" : "#f0fdf4",
            border: `1px solid ${error ? "#fecaca" : "#bbf7d0"}`,
            fontSize: 13,
            color: error ? "#ef4444" : "#16a34a",
          }}>
            {error || success}
          </div>
        )}

        {/* Scrollable content */}
        <div style={{ flex: 1, overflowY: "auto", padding: "20px 24px" }}>

          {/* ── REQUESTS TAB ── */}
          {tab === "requests" && (
            <div>
              <SectionTitle>Pending Join Requests</SectionTitle>
              {requests.length === 0 ? (
                <div style={{
                  textAlign: "center", padding: "48px 0",
                  color: COLORS.textMuted, fontSize: 14,
                }}>
                  <div style={{ fontSize: 32, marginBottom: 8 }}>🎉</div>
                  No pending requests
                </div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                  {requests.map(req => (
                    <div key={req.id} style={{
                      background: "white",
                      border: "1px solid #f1f5f9",
                      borderRadius: 12,
                      padding: "14px 16px",
                      display: "flex", alignItems: "center", gap: 12,
                    }}>
                      <img
                        src={req.photoURL || "https://ui-avatars.com/api/?name=" + req.displayName}
                        alt={req.displayName}
                        style={{ width: 40, height: 40, borderRadius: "50%", objectFit: "cover", flexShrink: 0 }}
                      />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <p style={{ fontWeight: 600, fontSize: 14, color: COLORS.dark, margin: 0 }}>
                          {req.displayName}
                        </p>
                        <p style={{ fontSize: 12, color: COLORS.textMuted, margin: "2px 0 0", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                          {req.email}
                        </p>
                      </div>
                      <div style={{ display: "flex", gap: 6, flexShrink: 0 }}>
                        <button
                          className="action-btn"
                          onClick={() => handleApprove(req)}
                          style={{
                            background: "#f0fdf4", color: "#16a34a",
                            borderColor: "#bbf7d0",
                          }}
                        >
                          ✓ Approve
                        </button>
                        <button
                          className="action-btn"
                          onClick={() => handleDeny(req)}
                          style={{
                            background: "#fff5f5", color: "#ef4444",
                            borderColor: "#fecaca",
                          }}
                        >
                          ✕ Deny
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ── MEMBERS TAB ── */}
          {tab === "members" && (
            <div>
              <SectionTitle>{members.length} Members</SectionTitle>
              <div>
                {members.map(member => (
                  <div key={member.id} className="member-row">
                    <img
                      src={member.photoURL || "https://ui-avatars.com/api/?name=" + member.displayName}
                      alt={member.displayName}
                      style={{ width: 36, height: 36, borderRadius: "50%", objectFit: "cover", flexShrink: 0 }}
                    />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <span style={{ fontSize: 14, fontWeight: 600, color: COLORS.dark }}>
                          {member.displayName}
                          {member.id === user.uid && (
                            <span style={{ fontSize: 11, color: COLORS.textMuted, fontWeight: 400, marginLeft: 4 }}>(you)</span>
                          )}
                        </span>
                        <RoleBadge role={member.role} />
                      </div>
                      <p style={{ fontSize: 12, color: COLORS.textMuted, margin: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        {member.email}
                      </p>
                    </div>

                    {/* Admin-only actions */}
                    {isAdmin && member.id !== user.uid && member.role !== "admin" && (
                      <div style={{ display: "flex", gap: 6, flexShrink: 0 }}>
                        <button
                          className="action-btn"
                          onClick={() => handleRoleChange(member.id, member.role, member.displayName)}
                          style={{
                            background: member.role === "moderator" ? "#f1f5f9" : "#e8f4fd",
                            color: member.role === "moderator" ? "#64748b" : "#3b82f6",
                            borderColor: member.role === "moderator" ? "#e2e8f0" : "#bfdbfe",
                          }}
                        >
                          {member.role === "moderator" ? "Demote" : "Promote"}
                        </button>
                        <button
                          className="action-btn"
                          onClick={() => handleRemoveMember(member.id, member.displayName)}
                          style={{
                            background: "#fff5f5", color: "#ef4444",
                            borderColor: "#fecaca",
                          }}
                        >
                          Kick
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ── SETTINGS TAB (admin only) ── */}
          {tab === "settings" && isAdmin && (
            <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>

              {/* Invite code */}
              <div>
                <SectionTitle>Invite Code</SectionTitle>
                <div style={{
                  background: "white", border: "1px solid #e2e8f0",
                  borderRadius: 12, padding: "14px 16px",
                  display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12,
                }}>
                  <span style={{
                    fontFamily: "monospace", fontSize: 20,
                    fontWeight: 700, letterSpacing: "0.15em",
                    color: COLORS.accent,
                  }}>
                    {inviteCode}
                  </span>
                  <button
                    className="action-btn"
                    onClick={handleCopyCode}
                    style={{
                      background: copied ? "#f0fdf4" : COLORS.surface,
                      color: copied ? "#16a34a" : COLORS.accent,
                      borderColor: copied ? "#bbf7d0" : COLORS.mid,
                      whiteSpace: "nowrap",
                    }}
                  >
                    {copied ? "✓ Copied!" : "Copy"}
                  </button>
                </div>
                <button
                  onClick={handleRegenerateCode}
                  style={{
                    marginTop: 8, fontSize: 12, color: COLORS.textMuted,
                    background: "none", border: "none", cursor: "pointer",
                    textDecoration: "underline", padding: 0,
                  }}
                >
                  Regenerate code
                </button>
              </div>

              {/* Calendar settings */}
              <div>
                <SectionTitle>Calendar Settings</SectionTitle>
                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  <input
                    className="input-field"
                    type="text"
                    value={calendarName}
                    onChange={e => setCalendarName(e.target.value)}
                    placeholder="Calendar name"
                  />
                  <input
                    className="input-field"
                    type="text"
                    value={description}
                    onChange={e => setDescription(e.target.value)}
                    placeholder="Description (optional)"
                  />
                  <button
                    className="btn-accent"
                    onClick={handleUpdateSettings}
                    disabled={loading}
                  >
                    {loading ? "Saving…" : "Save Settings"}
                  </button>
                </div>
              </div>

              {/* Danger Zone */}
              <div>
                <SectionTitle>Danger Zone</SectionTitle>
                <div style={{
                  border: "1px solid #fecaca",
                  borderRadius: 12,
                  padding: "16px",
                  background: "#fff5f5",
                }}>
                  <p style={{ fontSize: 13, color: "#ef4444", margin: "0 0 12px", fontWeight: 500 }}>
                    Permanently delete this calendar, all its events, and remove all members. This cannot be undone.
                  </p>
                  <button
                    className="action-btn"
                    onClick={() => setShowDeleteConfirm(true)}
                    style={{ background: "#ef4444", color: "white", borderColor: "#ef4444" }}
                  >
                    Delete Calendar
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
        {/* Delete Confirmation Modal */}
        {showDeleteConfirm && (
          <div style={{ position: "relative", zIndex: 400 }}>
            <Modal isOpen onClose={() => setShowDeleteConfirm(false)}>
              <div style={{
                background: "white", borderRadius: 16,
                padding: "28px 28px 24px", width: 360,
                boxShadow: "0 8px 32px rgba(0,0,0,0.18)",
                fontFamily: "inherit",
              }}>
                <div style={{ fontSize: 32, marginBottom: 12, textAlign: "center" }}>⚠️</div>
                <h3 style={{ fontSize: 17, fontWeight: 700, color: "#1e2a3a", margin: "0 0 8px", textAlign: "center" }}>
                  Delete "{activeCalendar?.name}"?
                </h3>
                <p style={{ fontSize: 13, color: "#64748b", textAlign: "center", margin: "0 0 24px", lineHeight: 1.5 }}>
                  This will permanently delete the calendar, all events, and remove all members. This cannot be undone.
                </p>
                <div style={{ display: "flex", gap: 10 }}>
                  <button
                    className="btn-ghost"
                    onClick={() => setShowDeleteConfirm(false)}
                    style={{ flex: 1 }}
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleDeleteCalendar}
                    disabled={loading}
                    style={{
                      flex: 1, padding: "10px 20px",
                      borderRadius: 10, border: "none",
                      background: loading ? "#fca5a5" : "#ef4444",
                      color: "white", fontSize: 14, fontWeight: 600,
                      cursor: loading ? "not-allowed" : "pointer",
                      fontFamily: "inherit",
                    }}
                  >
                    {loading ? "Deleting…" : "Yes, Delete"}
                  </button>
                </div>
              </div>
            </Modal>
          </div>
        )}
      </div>
    </div>
  )
}

export default AdminPanel