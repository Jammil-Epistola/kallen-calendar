import { useEffect } from "react"
import Modal from "./Modal"
import { CHANGELOG, LATEST_VERSION } from "../../data/changelog"
import styles from "../../pages/home.module.css"

// ─── Tag colours ─────────────────────────────────────────────────────────────
const TAG_STYLES = {
  Feature:     { bg: "#fff4e6", color: "#e07e20", border: "#ffd7a8" },
  Improvement: { bg: "#eef6ff", color: "#3b82f6", border: "#bfdbfe" },
  "Bug Fix":   { bg: "#fef2f2", color: "#ef4444", border: "#fecaca" },
}

// ─── Section header icons ─────────────────────────────────────────────────────
function TagIcon({ type }) {
  if (type === "Feature") return (
    <svg width="11" height="11" viewBox="0 0 24 24" fill="none">
      <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"
        stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
  if (type === "Improvement") return (
    <svg width="11" height="11" viewBox="0 0 24 24" fill="none">
      <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"
        stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
  return (
    <svg width="11" height="11" viewBox="0 0 24 24" fill="none">
      <path d="M9 9l6 6M15 9l-6 6" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2" />
    </svg>
  )
}

// ─── Component ────────────────────────────────────────────────────────────────
export default function UpdateLogModal({ onClose }) {
  // Lock body scroll while open
  useEffect(() => {
    document.body.style.overflow = "hidden"
    return () => { document.body.style.overflow = "" }
  }, [])

  return (
    <Modal isOpen onClose={onClose}>
      <div className={styles.logPanel} role="dialog" aria-modal="true" aria-label="Update Log">

        {/* ── Header ── */}
        <div className={styles.logHeader}>
          <div className={styles.logHeaderLeft}>
            <div className={styles.logIconWrap}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                <path
                  d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"
                  stroke="white" strokeWidth="2" strokeLinecap="round"
                />
              </svg>
            </div>
            <div>
              <h2 className={styles.logTitle}>What's New in Kallen</h2>
              <span className={styles.logLatestBadge}>Latest: {LATEST_VERSION}</span>
            </div>
          </div>

          <button onClick={onClose} className={styles.logCloseBtn} aria-label="Close update log">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
              <path d="M18 6L6 18M6 6l12 12" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        {/* ── Scrollable entries ── */}
        <div className={styles.logBody}>
          {CHANGELOG.map((entry, ei) => (
            <div key={ei} className={styles.logEntry}>

              {/* Version row */}
              <div className={styles.logVersionRow}>
                <span className={styles.logVersion}>{entry.version}</span>
                <span className={styles.logDate}>{entry.date}</span>
                {ei === 0 && <span className={styles.logNewPill}>● New</span>}
              </div>

              {/* Sections */}
              {entry.sections.map((sec, si) => {
                const tag = TAG_STYLES[sec.type] ?? TAG_STYLES["Feature"]
                return (
                  <div key={si} className={styles.logSection}>
                    <div
                      className={styles.logTag}
                      style={{ background: tag.bg, color: tag.color, border: `1px solid ${tag.border}` }}
                    >
                      <TagIcon type={sec.type} />
                      {sec.type}
                    </div>

                    <ul className={styles.logList}>
                      {sec.items.map((item, ii) => (
                        <li key={ii} className={styles.logItem}>
                          <span className={styles.logBullet} style={{ background: tag.color }} />
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                )
              })}

              {ei < CHANGELOG.length - 1 && <div className={styles.logDivider} />}
            </div>
          ))}
        </div>

      </div>
    </Modal>
  )
}