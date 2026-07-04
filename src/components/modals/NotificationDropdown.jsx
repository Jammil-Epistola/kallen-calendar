import Avatar from "../Avatars"

// ─── Notification Dropdown Component ──────────────────────────────────────────
// Displays pending join requests from team members
// Used in: CalendarMain for notification button
function NotificationDropdown({ isOpen = false, requests = [], onApprove, onDeny, onClose }) {
  if (!isOpen) return null

  const COLORS = {
    white: "#FFFFFF",
    dark: "#1C1A17",
    surface: "#FFF0E0",
    light2: "#D9D7D3",
    bg: "#FDF6EE",
    textMuted: "#7A6A5A",
  }

  return (
    <div
      style={{
        position: "absolute",
        top: "calc(100% + 10px)",
        right: 0,
        width: 360,
        background: COLORS.white,
        borderRadius: 18,
        boxShadow: "0 16px 48px rgba(28,26,23,0.16)",
        border: `1px solid ${COLORS.light2}`,
        zIndex: 150,
        animation: "popIn 0.15s ease",
        overflow: "hidden",
      }}
    >
      {/* Header */}
      <div
        style={{
          padding: "16px 18px 12px",
          borderBottom: `1px solid ${COLORS.light2}`,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          background: COLORS.surface,
        }}
      >
        <span style={{ fontSize: 14, fontWeight: 700, color: COLORS.dark }}>
          Join Requests
        </span>
        <button
          onClick={onClose}
          style={{
            background: "none",
            border: "none",
            cursor: "pointer",
            color: COLORS.textMuted,
            fontSize: 16,
            lineHeight: 1,
          }}
        >
          ✕
        </button>
      </div>

      {/* Content */}
      <div style={{ maxHeight: 380, overflowY: "auto" }}>
        {requests.length === 0 ? (
          <div
            style={{
              padding: "30px 18px",
              textAlign: "center",
              color: COLORS.textMuted,
              fontSize: 14,
            }}
          >
            No pending requests
          </div>
        ) : (
          requests.map(req => (
            <div
              key={req.id}
              style={{
                padding: "14px 18px",
                borderBottom: `1px solid ${COLORS.bg}`,
                display: "flex",
                alignItems: "center",
                gap: 12,
              }}
            >
              <Avatar src={req.photoURL} name={req.displayName} size={38} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <p
                  style={{
                    fontSize: 14,
                    fontWeight: 600,
                    color: COLORS.dark,
                    margin: 0,
                  }}
                >
                  {req.displayName}
                </p>
                <p
                  style={{
                    fontSize: 12,
                    color: COLORS.textMuted,
                    margin: 0,
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  }}
                >
                  {req.email}
                </p>
              </div>
              <div style={{ display: "flex", gap: 7, flexShrink: 0 }}>
                <button
                  onClick={() => onApprove(req)}
                  style={{
                    fontSize: 12,
                    fontWeight: 700,
                    padding: "5px 12px",
                    borderRadius: 8,
                    cursor: "pointer",
                    background: "#ECFDF5",
                    color: "#15803D",
                    border: "1px solid #A7F3D0",
                  }}
                >
                  ✓
                </button>
                <button
                  onClick={() => onDeny(req)}
                  style={{
                    fontSize: 12,
                    fontWeight: 700,
                    padding: "5px 12px",
                    borderRadius: 8,
                    cursor: "pointer",
                    background: "#FEF2F2",
                    color: "#DC2626",
                    border: "1px solid #FECACA",
                  }}
                >
                  ✕
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}

export default NotificationDropdown
