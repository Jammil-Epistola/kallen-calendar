import { useState } from "react"

function ShareModal({ isOpen, onClose, inviteCode = "" }) {
  const [copied, setCopied] = useState(false)

  const COLORS = {
    white: "#FFFFFF",
    dark: "#1C1A17",
    accent: "#C37224",
    surface: "#FFF0E0",
    bg: "#FDF6EE",
    light1: "#D8B79B",
    light2: "#D9D7D3",
    textMuted: "#7A6A5A",
  }

  function handleCopy() {
    navigator.clipboard.writeText(inviteCode)
    setCopied(true)
    setTimeout(() => setCopied(false), 2500)
  }

  if (!isOpen) return null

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
          borderRadius: 24,
          padding: 36,
          width: 400,
          maxWidth: "90vw",
          boxShadow: "0 32px 80px rgba(28,26,23,0.18)",
          animation: "popIn 0.2s ease",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 8 }}>
          <div
            style={{
              width: 40,
              height: 40,
              borderRadius: 12,
              background: COLORS.surface,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
              <circle cx="18" cy="5" r="3" stroke={COLORS.accent} strokeWidth="2" />
              <circle cx="6" cy="12" r="3" stroke={COLORS.accent} strokeWidth="2" />
              <circle cx="18" cy="19" r="3" stroke={COLORS.accent} strokeWidth="2" />
              <path d="M8.59 13.51l6.83 3.98M15.41 6.51l-6.82 3.98" stroke={COLORS.accent} strokeWidth="2" />
            </svg>
          </div>
          <div>
            <h3 style={{ fontSize: 18, fontWeight: 700, color: COLORS.dark, margin: 0 }}>
              Invite Team Members
            </h3>
            <p style={{ fontSize: 13, color: COLORS.textMuted, margin: 0 }}>
              Share this code to add members
            </p>
          </div>
        </div>

        <p
          style={{
            fontSize: 13,
            color: COLORS.textMuted,
            margin: "16px 0",
            lineHeight: 1.6,
            background: COLORS.surface,
            borderRadius: 12,
            padding: "10px 14px",
          }}
        >
          Members will be placed in a queue until an admin or moderator approves them.
        </p>

        <div
          style={{
            background: COLORS.bg,
            border: `2px dashed ${COLORS.light1}`,
            borderRadius: 16,
            padding: "24px",
            textAlign: "center",
            marginBottom: 20,
          }}
        >
          <p
            style={{
              fontSize: 11,
              fontWeight: 700,
              color: COLORS.textMuted,
              letterSpacing: "0.1em",
              margin: "0 0 10px",
              textTransform: "uppercase",
            }}
          >
            Invite Code
          </p>
          <p style={{ fontFamily: "monospace", fontSize: 36, fontWeight: 800, letterSpacing: "0.3em", color: COLORS.accent, margin: 0 }}>
            {inviteCode}
          </p>
        </div>

        <div style={{ display: "flex", gap: 10 }}>
          <button
            onClick={handleCopy}
            style={{
              flex: 1,
              background: copied ? "#ECFDF5" : COLORS.accent,
              color: copied ? "#15803D" : "white",
              border: `1px solid ${copied ? "#A7F3D0" : "transparent"}`,
              padding: "13px 0",
              borderRadius: 12,
              fontSize: 14,
              fontWeight: 700,
              cursor: "pointer",
              transition: "all 0.2s",
              fontFamily: "inherit",
              letterSpacing: "0.01em",
            }}
          >
            {copied ? "✓ Copied!" : "Copy Code"}
          </button>
          <button
            onClick={onClose}
            style={{
              background: COLORS.bg,
              color: COLORS.dark,
              border: `1px solid ${COLORS.light2}`,
              padding: "13px 22px",
              borderRadius: 12,
              fontSize: 14,
              fontWeight: 600,
              cursor: "pointer",
              fontFamily: "inherit",
            }}
          >
            Done
          </button>
        </div>
      </div>
    </div>
  )
}

export default ShareModal
