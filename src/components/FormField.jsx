// ─── FormField ────────────────────────────────────────────────────────────────
// Labelled text input used inside the Create and Join calendar modals.
// Accepts a label prop plus any standard <input> attributes via spread.
function FormField({ label, ...props }) {
  return (
    <div style={{ marginBottom: "14px" }}>
      <label style={{
        display: "block",
        fontSize: "13px",
        fontWeight: "600",
        color: "#8a4a1a",
        marginBottom: "6px",
      }}>
        {label}
      </label>
      <input
        {...props}
        style={{
          width: "100%",
          padding: "10px 14px",
          borderRadius: "10px",
          border: "1.5px solid #FFD7B5",
          background: "#FFF9F4",
          fontSize: "14px",
          color: "#2D1A0E",
          outline: "none",
          transition: "border-color 0.15s",
          boxSizing: "border-box",
        }}
        onFocus={e => (e.target.style.borderColor = "#FF9248")}
        onBlur={e  => (e.target.style.borderColor = "#FFD7B5")}
      />
    </div>
  )
}

export default FormField