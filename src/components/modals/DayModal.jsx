import { formatDisplayDate } from "../../utils"

function DayModal({ isOpen, dateStr, onClose, onAddEvent }) {
  if (!isOpen || !dateStr) return null

  const COLORS = {
    white: "#FFFFFF",
    dark: "#1C1A17",
    accent: "#C37224",
    surface: "#FFF0E0",
    bg: "#FDF6EE",
    light2: "#D9D7D3",
    textMuted: "#7A6A5A",
  }

  return (
    <div
      onClick={onClose}
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(28,26,23,0.5)",
        zIndex: 300,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <div
        onClick={e => e.stopPropagation()}
        style={{
          background: COLORS.white,
          borderRadius: 22,
          padding: "32px",
          width: 380,
          maxWidth: "90vw",
          boxShadow: "0 32px 80px rgba(28,26,23,0.18)",
          animation: "popIn 0.2s ease",
          position: "relative",
        }}
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          style={{
            position: "absolute",
            top: 16,
            right: 16,
            width: 32,
            height: 32,
            borderRadius: 9,
            border: `1px solid ${COLORS.light2}`,
            background: COLORS.bg,
            cursor: "pointer",
            fontSize: 15,
            color: COLORS.textMuted,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontFamily: "inherit",
          }}
        >
          ✕
        </button>

        {/* Icon */}
        <div
          style={{
            width: 48,
            height: 48,
            borderRadius: 14,
            background: COLORS.surface,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            marginBottom: 16,
          }}
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
            <rect x="3" y="4" width="18" height="17" rx="3" stroke={COLORS.accent} strokeWidth="2" />
            <path d="M3 9h18" stroke={COLORS.accent} strokeWidth="2" />
            <path d="M8 2v4M16 2v4" stroke={COLORS.accent} strokeWidth="2" strokeLinecap="round" />
          </svg>
        </div>

        <h3
          style={{
            fontSize: 18,
            fontWeight: 800,
            color: COLORS.dark,
            margin: "0 0 6px",
            letterSpacing: "-0.01em",
          }}
        >
          {formatDisplayDate(dateStr)}
        </h3>

        <p
          style={{
            fontSize: 14,
            color: COLORS.textMuted,
            margin: "0 0 26px",
            lineHeight: 1.5,
          }}
        >
          No events scheduled for this day. Would you like to add one?
        </p>

        <div style={{ display: "flex", gap: 10 }}>
          <button
            onClick={() => {
              onAddEvent(dateStr)
              onClose()
            }}
            style={{
              flex: 1,
              background: COLORS.accent,
              color: "white",
              border: "none",
              padding: "13px 0",
              borderRadius: 12,
              fontSize: 14,
              fontWeight: 700,
              cursor: "pointer",
              fontFamily: "inherit",
              transition: "background 0.15s",
              letterSpacing: "0.01em",
            }}
          >
            + Add Event
          </button>

          <button
            onClick={onClose}
            style={{
              background: COLORS.bg,
              color: COLORS.dark,
              border: `1px solid ${COLORS.light2}`,
              padding: "13px 20px",
              borderRadius: 12,
              fontSize: 14,
              fontWeight: 600,
              cursor: "pointer",
              fontFamily: "inherit",
            }}
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  )
}

export default DayModal