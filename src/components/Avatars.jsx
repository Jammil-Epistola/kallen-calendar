export function Avatar({ src, name, size = 32 }) {
  const fallback = `https://ui-avatars.com/api/?name=${encodeURIComponent(name || "U")}&background=D49573&color=C37224&bold=true`

  return (
    <img
      src={src || fallback}
      alt={name || "Avatar"}
      style={{
        width: size,
        height: size,
        borderRadius: "50%",
        objectFit: "cover",
        border: "2px solid rgba(255,255,255,0.6)",
        flexShrink: 0,
      }}
    />
  )
}

export function MemberAvatars({ count }) {
  const shown = Math.min(count, 4)
  const colors = ["#FF9248", "#FFB38A", "#F28C28", "#FFD7B5"]

  return (
    <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
      <div style={{ display: "flex" }}>
        {Array.from({ length: shown }).map((_, i) => (
          <div
            key={i}
            style={{
              width: "26px",
              height: "26px",
              borderRadius: "50%",
              background: colors[i],
              border: "2px solid #FFF5EC",
              marginLeft: i === 0 ? 0 : "-8px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
            }}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
              <circle cx="12" cy="8" r="4" fill="white" opacity="0.9" />
              <path d="M4 20c0-4 3.6-7 8-7s8 3 8 7" fill="white" opacity="0.9" />
            </svg>
          </div>
        ))}
      </div>
      <span style={{ fontSize: "13px", color: "#b36a2a", marginLeft: "4px" }}>
        {count} {count === 1 ? "member" : "members"}
      </span>
    </div>
  )
}

export default Avatar