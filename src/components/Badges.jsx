export function RoleBadge({ role = "member" }) {
  const ROLE_COLORS = {
    admin:     { bg: "#FFF0DC", color: "#C37224" },
    moderator: { bg: "#EBF4FF", color: "#2563EB" },
    member:    { bg: "#F5F3F0", color: "#7A6A5A" },
  }

  const roleLabels = {
    admin:     "Admin",
    moderator: "Mod",
    member:    "Member",
  }

  const config = ROLE_COLORS[role] || ROLE_COLORS.member
  const label = roleLabels[role] || role

  return (
    <span style={{
      fontSize: 10,
      fontWeight: 700,
      background: config.bg,
      color: config.color,
      padding: "2px 8px",
      borderRadius: 20,
      letterSpacing: "0.03em",
      display: "inline-block",
      whiteSpace: "nowrap",
    }}>
      {label}
    </span>
  )
}

export function StatusBadge({ status = "past" }) {
  const STATUS_STYLE = {
    upcoming: { bg: "#EBF4FF", color: "#2563EB" },
    ongoing:  { bg: "#ECFDF5", color: "#15803D" },
    past:     { bg: "#F5F3F0", color: "#7A6A5A" },
  }

  const config = STATUS_STYLE[status] || STATUS_STYLE.past

  return (
    <span style={{
      fontSize: 12,
      fontWeight: 700,
      background: config.bg,
      color: config.color,
      padding: "3px 12px",
      borderRadius: 20,
      letterSpacing: "0.01em",
      display: "inline-block",
      whiteSpace: "nowrap",
      textTransform: "capitalize",
    }}>
      {status}
    </span>
  )
}
