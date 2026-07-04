// ─── Base Modal Overlay Component ─────────────────────────────────────────────
// Generic modal wrapper with backdrop overlay
// Used by: ShareModal, EventDetailModal, DayModal, AddEventModal
function Modal({ isOpen = true, onClose, children, theme = "light" }) {
  if (!isOpen) return null

  const isDark = theme === "dark"

  return (
    <div
      onClick={onClose}
      style={{
        position: "fixed",
        inset: 0,
        background: isDark ? "rgba(28,26,23,0.5)" : "rgba(45, 26, 14, 0.35)",
        zIndex: 100,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        backdropFilter: "blur(3px)",
        padding: "24px",
      }}
    >
      <div onClick={e => e.stopPropagation()}>{children}</div>
    </div>
  )
}

export default Modal
