function AddEventModal({ isOpen, onClose, children }) {
  if (!isOpen) return null

  const COLORS = {
    white: "#FFFFFF",
    navbar: "#C37224",
  }

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(28,26,23,0.5)",
        zIndex: 200,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "24px",
      }}
    >
      <div
        style={{
          background: COLORS.white,
          borderRadius: 26,
          width: "100%",
          maxWidth: 600,
          maxHeight: "calc(100vh - 48px)",
          overflowY: "auto",
          boxShadow: "0 40px 100px rgba(28,26,23,0.22)",
          animation: "popIn 0.2s ease",
          position: "relative",
        }}
      >
        {/* Header Stripe */}
        <div
          style={{
            background: COLORS.navbar,
            borderRadius: "26px 26px 0 0",
            padding: "28px 32px 24px",
            position: "sticky",
            top: 0,
            zIndex: 1,
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <div
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 12,
                  background: "rgba(255,255,255,0.15)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                  <rect x="3" y="4" width="18" height="17" rx="3" stroke="white" strokeWidth="2" />
                  <path d="M3 9h18" stroke="white" strokeWidth="2" />
                  <path d="M8 2v4M16 2v4" stroke="white" strokeWidth="2" strokeLinecap="round" />
                  <path d="M12 13v4M10 15h4" stroke="white" strokeWidth="2" strokeLinecap="round" />
                </svg>
              </div>
              <div>
                <h2
                  style={{
                    fontSize: 20,
                    fontWeight: 800,
                    color: "white",
                    margin: 0,
                    letterSpacing: "-0.01em",
                  }}
                >
                  Add New Event
                </h2>
                <p style={{ fontSize: 13, color: "rgba(255,255,255,0.7)", margin: 0 }}>
                  Fill in the event details below
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              style={{
                width: 34,
                height: 34,
                borderRadius: 10,
                border: "1px solid rgba(255,255,255,0.25)",
                background: "rgba(255,255,255,0.12)",
                cursor: "pointer",
                fontSize: 16,
                color: "rgba(255,255,255,0.85)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontFamily: "inherit",
                transition: "background 0.15s",
              }}
            >
              ✕
            </button>
          </div>
        </div>

        {/* Form Body */}
        <div style={{ padding: "28px 32px 32px" }}>{children}</div>
      </div>
    </div>
  )
}

export default AddEventModal
