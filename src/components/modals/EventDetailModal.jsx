import { formatDisplayDate } from "../../utils"
import { EVENT_TYPES, STATUS_STYLE } from "../../constants"

const COLORS = {
  headerBg:  "#A0521A",
  white:     "#FFFFFF",
  dark:      "#2D1A0E",
  accent:    "#C37224",
  surface:   "#FFF9F4",
  dateBg:    "#FFF0E0",
  bg:        "#FDF6EE",
  border:    "#FFD7B5",
  light1:    "#D8B79B",
  textMuted: "#7A4A1A",
  label:     "#8a4a1a",
}

function EventDetailModal({ isOpen, event, onClose, onMarkDone, onDelete, onEdit }) {
  if (!isOpen || !event) return null

  const typeInfo = EVENT_TYPES.find(t => t.value === event.type) || EVENT_TYPES[1]
  const ss       = STATUS_STYLE[event.status] || STATUS_STYLE.past
  const isPast   = event.status === "past"

  return (
    <div
      onClick={onClose}
      style={{
        position: "fixed", inset: 0,
        background: "rgba(28,18,8,0.55)",
        zIndex: 300,
        display: "flex", alignItems: "center", justifyContent: "center",
      }}
    >
      <div
        onClick={e => e.stopPropagation()}
        style={{
          background: COLORS.white,
          borderRadius: 18,
          width: 480,
          maxWidth: "92vw",
          boxShadow: "0 8px 40px rgba(28,18,8,0.18)",
          animation: "popIn 0.2s ease",
          overflow: "hidden",
        }}
      >
        {/* ── Brown Header ── */}
        <div style={{
          background: COLORS.headerBg,
          padding: "20px 22px 18px",
          display: "flex",
          alignItems: "flex-start",
          gap: 14,
        }}>
          {/* Calendar icon bubble */}
          <div style={{
            width: 40, height: 40, borderRadius: 10, flexShrink: 0,
            background: "rgba(255,255,255,0.18)",
            display: "flex", alignItems: "center", justifyContent: "center",
            marginTop: 2,
          }}>
            <span style={{ fontSize: 20 }}>📅</span>
          </div>

          {/* Title + status + type pill */}
          <div style={{ flex: 1, minWidth: 0 }}>
            {/* Title row */}
            <div style={{
              display: "flex", alignItems: "center",
              gap: 8, marginBottom: 6,
            }}>
              <h2 style={{
                fontSize: 17, fontWeight: 800,
                color: COLORS.white, margin: 0, lineHeight: 1.25,
                whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis",
              }}>
                {event.title}
              </h2>
              <span style={{
                flexShrink: 0,
                fontSize: 11, fontWeight: 700,
                background: "rgba(255,255,255,0.22)",
                color: COLORS.white,
                padding: "2px 9px", borderRadius: 20,
                border: "1px solid rgba(255,255,255,0.35)",
                textTransform: "capitalize",
              }}>
                {event.status}
              </span>
            </div>

            {/* Type pill */}
            <div style={{
              display: "inline-flex", alignItems: "center", gap: 5,
              background: "rgba(255,255,255,0.15)",
              borderRadius: 20, padding: "2px 9px",
            }}>
              <div style={{
                width: 6, height: 6, borderRadius: "50%",
                background: COLORS.border, flexShrink: 0,
              }} />
              <span style={{
                fontSize: 11, fontWeight: 600,
                color: "rgba(255,255,255,0.85)",
                textTransform: "uppercase", letterSpacing: "0.06em",
              }}>
                {typeInfo.label}
              </span>
            </div>
          </div>

          {/* Close button */}
          <button
            onClick={onClose}
            style={{
              flexShrink: 0,
              width: 28, height: 28, borderRadius: 8,
              border: "1px solid rgba(255,255,255,0.3)",
              background: "rgba(255,255,255,0.15)",
              cursor: "pointer", color: COLORS.white, fontSize: 13,
              display: "flex", alignItems: "center", justifyContent: "center",
              fontFamily: "inherit",
            }}
          >
            ✕
          </button>
        </div>

        {/* ── Date/time bar ── */}
        <div style={{
          background: COLORS.dateBg,
          padding: "10px 22px",
          borderBottom: `1px solid ${COLORS.border}`,
          display: "flex", alignItems: "center", flexWrap: "wrap",
          gap: 6, fontSize: 13, color: COLORS.textMuted,
        }}>
          <span>📅</span>
          <span>{formatDisplayDate(event.date)}</span>
          {event.startTime && (
            <>
              <span style={{ color: COLORS.light1 }}>·</span>
              <span>⏰ {event.startTime}</span>
              {event.endTime && <><span>–</span><span>{event.endTime}</span></>}
            </>
          )}
          {event.isRecurring && (
            <>
              <span style={{ color: COLORS.light1 }}>·</span>
              <span style={{
                fontSize: 11, color: COLORS.accent,
                background: "rgba(195,114,36,0.1)",
                padding: "2px 8px", borderRadius: 20,
              }}>
                ↻ {event.recurrence}
              </span>
            </>
          )}
        </div>

        {/* ── Body ── */}
        <div style={{ padding: "18px 22px 22px", display: "flex", flexDirection: "column", gap: 12 }}>

          {/* Creator */}
          <div style={{
            display: "flex", alignItems: "center", gap: 10,
            padding: "10px 14px",
            background: COLORS.surface,
            borderRadius: 10,
            border: `1.5px solid ${COLORS.border}`,
          }}>
            <img
              src={event.creatorPhoto || `https://ui-avatars.com/api/?name=${encodeURIComponent(event.creatorName || "U")}&background=D49573&color=6B2D0A&bold=true`}
              alt={event.creatorName}
              style={{
                width: 34, height: 34, borderRadius: "50%",
                objectFit: "cover", flexShrink: 0,
              }}
            />
            <div>
              <p style={{ fontSize: 11, color: COLORS.label, fontWeight: 600, margin: 0, textTransform: "uppercase", letterSpacing: "0.05em" }}>
                Created by
              </p>
              <p style={{ fontSize: 13, fontWeight: 600, color: COLORS.dark, margin: 0 }}>
                {event.creatorName || "Unknown"}
              </p>
            </div>
          </div>

          {/* Description */}
          {event.description && (
            <div style={{
              background: COLORS.surface,
              borderRadius: 10,
              padding: "12px 14px",
              border: `1.5px solid ${COLORS.border}`,
            }}>
              <p style={{ fontSize: 11, color: COLORS.label, fontWeight: 600, margin: "0 0 5px", textTransform: "uppercase", letterSpacing: "0.05em" }}>
                Description
              </p>
              <p style={{ fontSize: 14, color: COLORS.dark, margin: 0, lineHeight: 1.65 }}>
                {event.description}
              </p>
            </div>
          )}

          {/* Location */}
          {event.location && (
            <div style={{
              display: "flex", alignItems: "center", gap: 8,
              fontSize: 13, color: COLORS.textMuted, padding: "0 2px",
            }}>
              <span>📍</span>
              {event.location}
            </div>
          )}

          <div style={{ height: 1, background: COLORS.border }} />

          {/* Actions */}
          <div style={{ display: "flex", gap: 8 }}>
            {!isPast && (
              <button
                onClick={() => { onMarkDone(event); onClose() }}
                style={{
                  flex: 1, padding: "10px 0", borderRadius: 10,
                  background: "#ECFDF5", color: "#15803D",
                  border: "1.5px solid #A7F3D0",
                  fontSize: 13, fontWeight: 700,
                  cursor: "pointer", fontFamily: "inherit",
                }}
              >
                ✓ Mark done
              </button>
            )}
            <button
              onClick={() => { onEdit(event); onClose() }}
              style={{
                flex: 1, padding: "10px 0", borderRadius: 10,
                background: "#EBF4FF", color: "#2563EB",
                border: "1.5px solid #BFDBFE",
                fontSize: 13, fontWeight: 700,
                cursor: "pointer", fontFamily: "inherit",
              }}
            >
              ✎ Edit
            </button>
            <button
              onClick={() => { onDelete(event.id); onClose() }}
              style={{
                flex: 1, padding: "10px 0", borderRadius: 10,
                background: "#FEF2F2", color: "#DC2626",
                border: "1.5px solid #FECACA",
                fontSize: 13, fontWeight: 700,
                cursor: "pointer", fontFamily: "inherit",
              }}
            >
              🗑 Delete
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default EventDetailModal