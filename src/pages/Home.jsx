import { useState, useEffect, useRef, useCallback } from "react"
import { useAuth } from "../context/AuthContext"
import { useNavigate } from "react-router-dom"
import styles from "./home.module.css"
import slide1 from "../assets/home_slide1.png"
import slide2 from "../assets/home_slide2.png"
import UpdateLogModal from "../components/modals/UpdateLogModal"
import { LATEST_VERSION } from "../data/changelog"

// Constants
const SLIDES = [slide1, slide2]
const SLIDE1_IDX = 0
const PAN_DURATION = 6000
const EXIT_DURATION = 700

//  Colors 
const COLORS = {
  bg: "#F9F6EE",
  surface: "#FFD7B5",
  mid: "#FFB38A",
  primary: "#FF9248",
  accent: "#F28C28",
  dark: "#1e2a3a",
  darkMuted: "#3a4a5c",
  text: "#2d3748",
  textMuted: "#64748b",
}

const SLIDE1_SHAPES = [
  { id: 0, top: "10%", left: "80%", w: 30, h: 30, bg: COLORS.primary, radius: "50%", delay: 0, type: "float" },
  { id: 1, top: "75%", left: "78%", w: 22, h: 22, bg: COLORS.accent, radius: "6px", delay: 60, type: "diamond" },
  { id: 2, top: "82%", left: "8%", w: 26, h: 26, bg: COLORS.surface, radius: "50%", delay: 120, type: "float" },
  { id: 3, top: "4%", left: "14%", w: 14, h: 14, bg: "transparent", radius: "50%", delay: 80, type: "spin" },
  { id: 4, top: "50%", left: "91%", w: 12, h: 12, bg: COLORS.mid, radius: "50%", delay: 180, type: "float" },
  { id: 5, top: "55%", left: "3%", w: 10, h: 10, bg: COLORS.primary, radius: "3px", delay: 40, type: "spin-slow" },
  { id: 6, top: "25%", left: "88%", w: 8, h: 8, bg: COLORS.accent, radius: "50%", delay: 220, type: "float" },
]

const SLIDE2_SHAPES = [
  { id: 0, top: "8%", left: "78%", w: 34, h: 34, bg: COLORS.accent, radius: "50%", delay: 0, type: "float" },
  { id: 1, top: "72%", left: "82%", w: 28, h: 28, bg: COLORS.surface, radius: "50%", delay: 80, type: "float" },
  { id: 2, top: "80%", left: "12%", w: 20, h: 20, bg: COLORS.primary, radius: "4px", delay: 160, type: "diamond" },
  { id: 3, top: "6%", left: "18%", w: 16, h: 16, bg: "transparent", radius: "50%", delay: 120, type: "spin" },
  { id: 4, top: "45%", left: "88%", w: 14, h: 14, bg: COLORS.mid, radius: "3px", delay: 200, type: "spin-slow" },
  { id: 5, top: "60%", left: "5%", w: 10, h: 10, bg: COLORS.accent, radius: "50%", delay: 60, type: "float" },
  { id: 6, top: "22%", left: "90%", w: 10, h: 10, bg: COLORS.mid, radius: "50%", delay: 240, type: "float" },
]

const PREFERS_REDUCED_MOTION =
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches

// Icons
function GoogleIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
      <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
      <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
      <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" fill="#FBBC05" />
      <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
    </svg>
  )
}

function LinkedInIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
      <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
    </svg>
  )
}

function DecoShapes({ show, exiting, slideIdx }) {
  const shapes = slideIdx === SLIDE1_IDX ? SLIDE1_SHAPES : SLIDE2_SHAPES

  return (
    <>
      {shapes.map(s => {
        const isRing = s.type === "spin"
        const isDiamond = s.type === "diamond"

        const animClass =
          s.type === "spin" ? styles.decoSpin :
            s.type === "spin-slow" ? styles.decoSpinSlow :
              styles.decoFloat

        let transform = "scale(0)"
        let opacity = 0
        let transition = `transform 0.45s cubic-bezier(0.34,1.56,0.64,1) ${s.delay}ms, opacity 0.3s ease ${s.delay}ms`

        if (exiting) {
          transform = "scale(0)"
          opacity = 0
          transition = "transform 0.35s ease, opacity 0.35s ease"
        } else if (show) {
          transform = isDiamond ? "scale(1) rotate(45deg)" : "scale(1)"
          opacity = 1
        }

        if (PREFERS_REDUCED_MOTION) {
          transform = show && !exiting ? (isDiamond ? "scale(1) rotate(45deg)" : "scale(1)") : "scale(0)"
          opacity = show && !exiting ? 1 : 0
          transition = "none"
        }

        return (
          <div
            key={s.id}
            className={PREFERS_REDUCED_MOTION ? "" : animClass}
            style={{
              position: "absolute",
              top: s.top,
              left: s.left,
              width: s.w,
              height: s.h,
              borderRadius: s.radius,
              background: s.bg,
              border: isRing ? `3px solid ${COLORS.mid}` : "none",
              transform,
              opacity,
              transition,
              zIndex: 20,
              pointerEvents: "none",
            }}
          />
        )
      })}
    </>
  )
}

function Carousel() {
  const total = SLIDES.length
  const [activeIdx, setActiveIdx] = useState(0)
  const [isExiting, setIsExiting] = useState(false)
  const [decoVisible, setDecoVisible] = useState(true)
  const [decoExiting, setDecoExiting] = useState(false)
  const [paused, setPaused] = useState(false)

  const panTimer = useRef(null)
  const exitTimer = useRef(null)

  const advance = useCallback(() => {
    setDecoExiting(true)
    setDecoVisible(false)
    setIsExiting(true)
    exitTimer.current = setTimeout(() => {
      setActiveIdx(prev => (prev + 1) % total)
    }, EXIT_DURATION)
  }, [total])

  useEffect(() => {
    clearTimeout(panTimer.current)
    clearTimeout(exitTimer.current)
    setIsExiting(false)
    setDecoExiting(false)
    setDecoVisible(true)

    if (paused || PREFERS_REDUCED_MOTION) return

    panTimer.current = setTimeout(advance, PAN_DURATION)

    return () => {
      clearTimeout(panTimer.current)
      clearTimeout(exitTimer.current)
    }
  }, [activeIdx, total, paused, advance])

  return (
    <div style={{ position: "relative", width: "100%" }}>
      {/* Pause / Play — required by WCAG 2.2.2 for auto-advancing content */}
      <button
        onClick={() => setPaused(p => !p)}
        aria-label={paused ? "Play slideshow" : "Pause slideshow"}
        style={{
          position: "absolute",
          bottom: 12,
          right: 12,
          zIndex: 30,
          width: 32,
          height: 32,
          borderRadius: "50%",
          border: "none",
          background: "rgba(30,42,58,0.55)",
          backdropFilter: "blur(6px)",
          color: "white",
          cursor: "pointer",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: 13,
          transition: "background 0.2s ease",
        }}
        onMouseEnter={e => { e.currentTarget.style.background = "rgba(30,42,58,0.8)" }}
        onMouseLeave={e => { e.currentTarget.style.background = "rgba(30,42,58,0.55)" }}
      >
        {paused ? "▶" : "⏸"}
      </button>

      <div style={{
        position: "relative",
        width: "100%",
        aspectRatio: "16/9",
        overflow: "hidden",
        borderRadius: "16px",
      }}>
        {SLIDES.map((src, i) => {
          const isActive = i === activeIdx

          let opacity = isActive ? 1 : 0
          let transform = "scale(1)"
          let transition = "none"
          let zIndex = isActive ? 10 : 0
          let animation = "none"
          let pointerEvents = isActive ? "auto" : "none"

          if (isActive) {
            if (isExiting) {
              opacity = 0
              transform = "scale(0.96)"
              transition = `opacity ${EXIT_DURATION}ms ease, transform ${EXIT_DURATION}ms ease`
              animation = "none"
            } else {
              transform = "translateX(0%)"
              transition = "none"
              animation = PREFERS_REDUCED_MOTION
                ? "none"
                : `slowPan ${PAN_DURATION}ms linear forwards`
            }
          }

          return (
            <div
              key={i}
              style={{
                position: "absolute",
                inset: 0,
                zIndex,
                opacity,
                transform,
                transition,
                animation,
                pointerEvents,
                willChange: "transform, opacity",
              }}
            >
              <img
                src={src}
                alt={`Kallen preview ${i + 1}`}
                style={{
                  width: "100%",
                  height: "100%",
                  objectFit: "contain",
                  display: "block",
                  filter: "drop-shadow(0 12px 32px rgba(0,0,0,0.10))",
                }}
              />
              <DecoShapes
                show={decoVisible && isActive}
                exiting={decoExiting && isActive}
                slideIdx={i}
              />
            </div>
          )
        })}
      </div>
    </div>
  )
}

function Home() {
  const { user, loginWithGoogle } = useAuth()
  const navigate = useNavigate()
  const [scrolled, setScrolled] = useState(false)
  const [logOpen, setLogOpen] = useState(false)

  useEffect(() => {
    if (user) navigate("/calendar")
  }, [user, navigate])

  // Scroll handler throttled with requestAnimationFrame
  useEffect(() => {
    let ticking = false
    const handleScroll = () => {
      if (!ticking) {
        requestAnimationFrame(() => {
          setScrolled(window.scrollY > 20)
          ticking = false
        })
        ticking = true
      }
    }
    window.addEventListener("scroll", handleScroll, { passive: true })
    return () => window.removeEventListener("scroll", handleScroll)
  }, [])

  return (
    <div style={{ fontFamily: "'DM Sans', sans-serif", background: COLORS.bg, minHeight: "100vh", overflowX: "hidden" }}>

      {/* Navbar */}
      <nav
        className={scrolled ? styles.navScrolled : ""}
        style={{
          position: "fixed",
          top: 0, left: 0, right: 0,
          zIndex: 100,
          background: "transparent",
          padding: "0 32px",
          height: 64,
          display: "flex",
          alignItems: "center",
          transition: "all 0.3s ease",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{
            width: 36, height: 36, background: COLORS.accent,
            borderRadius: 10, display: "flex", alignItems: "center", justifyContent: "center",
          }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
              <rect x="3" y="4" width="18" height="17" rx="3" stroke="white" strokeWidth="2" />
              <path d="M3 9h18" stroke="white" strokeWidth="2" />
              <path d="M8 2v4M16 2v4" stroke="white" strokeWidth="2" strokeLinecap="round" />
              <rect x="7" y="13" width="3" height="3" rx="0.5" fill="white" />
              <rect x="13" y="13" width="3" height="3" rx="0.5" fill="white" />
            </svg>
          </div>
          <span style={{ fontWeight: 700, fontSize: 18, color: COLORS.dark, fontFamily: "'DM Serif Display', serif" }}>
            Kallen
          </span>
        </div>
        <div style={{ marginLeft: "auto" }}>
          <button
            onClick={() => setLogOpen(true)}
            className={styles.changelogBtn}
            aria-label="Open update log"
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none">
              <path
                d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"
                stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"
              />
            </svg>
            What's New
            <span className={styles.changelogVersion}>{LATEST_VERSION}</span>
          </button>

          {logOpen && <UpdateLogModal onClose={() => setLogOpen(false)} />}
        </div>
      </nav>

      {/* Hero Section */}
      <section style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        padding: "80px 48px 40px",
        maxWidth: 1300,
        margin: "0 auto",
        position: "relative",
      }}>
        <div className={styles.bubble1} style={{
          position: "absolute", top: 100, right: 40, width: 480, height: 480,
          borderRadius: "60% 40% 55% 45% / 50% 60% 40% 50%",
          background: COLORS.surface, opacity: 0.5, zIndex: 0,
          filter: "blur(55px)", pointerEvents: "none",
        }} />
        <div className={styles.bubble2} style={{
          position: "absolute", bottom: 60, left: -60, width: 340, height: 340,
          borderRadius: "45% 55% 40% 60% / 55% 45% 60% 40%",
          background: COLORS.mid, opacity: 0.28, zIndex: 0,
          filter: "blur(50px)", pointerEvents: "none",
        }} />
        <div className={styles.bubble3} style={{
          position: "absolute", top: "50%", left: "38%", width: 220, height: 220,
          borderRadius: "50% 50% 40% 60% / 40% 60% 50% 50%",
          background: COLORS.primary, opacity: 0.13, zIndex: 0,
          filter: "blur(40px)", pointerEvents: "none",
        }} />

        <div
          className={styles.heroGrid}
          style={{ display: "flex", alignItems: "center", gap: 48, width: "100%", position: "relative", zIndex: 1 }}
        >
          <div
            className={`${styles.heroText} ${styles.fadeIn}`}
            style={{ flex: "0 0 auto", maxWidth: 480, display: "flex", flexDirection: "column", alignItems: "flex-start" }}
          >
            <h1
              className={styles.heroHeading}
              style={{
                fontFamily: "'DM Serif Display', serif",
                fontSize: 52, lineHeight: 1.15,
                color: COLORS.dark, marginBottom: 20, fontWeight: 400,
              }}
            >
              Sync Your Team in{" "}
              <span style={{ color: COLORS.accent, fontStyle: "italic" }}>Real Time</span>
              {", "}Not Just Your Schedule.
            </h1>

            <p style={{ fontSize: 16, color: COLORS.textMuted, lineHeight: 1.7, marginBottom: 32, maxWidth: 440 }}>
              A shared calendar for the team — manage events, see who scheduled what,
              and stay aligned with a single invite link.
            </p>

            <button className={styles.btnPrimary} onClick={loginWithGoogle}>
              <GoogleIcon />
              Login with Google
            </button>

            <div style={{ display: "flex", alignItems: "center", gap: 24, marginTop: 28, flexWrap: "wrap" }}>
              {[
                { icon: "⚡", label: "Real-time Sync" },
                { icon: "🔔", label: "Smart Notifications" },
                { icon: "🔒", label: "Invite-only Access" },
              ].map((item, i) => (
                <div key={i} style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <span style={{ fontSize: 14 }}>{item.icon}</span>
                  <span style={{ fontSize: 13, color: COLORS.textMuted, fontWeight: 500 }}>{item.label}</span>
                </div>
              ))}
            </div>
          </div>

          <div
            className={styles.fadeInDelay}
            style={{ flex: 1, display: "flex", justifyContent: "center", alignItems: "center", minWidth: 0 }}
          >
            <Carousel />
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section style={{ background: COLORS.surface, padding: "80px 48px" }}>
        <div style={{ maxWidth: 1100, margin: "0 auto" }}>
          <div style={{ textAlign: "center", marginBottom: 56 }}>
            <h2 style={{
              fontFamily: "'DM Serif Display', serif",
              fontSize: 36, color: COLORS.dark, fontWeight: 400, marginBottom: 12,
            }}>
              What Makes Kallen Different
            </h2>
            <p style={{ color: COLORS.textMuted, fontSize: 15 }}>
              Built specifically for small, coordinated teams who need clarity — not complexity
            </p>
          </div>

          <div className={styles.featuresGrid} style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 24 }}>
            {/* Card 1 — Live Sync */}
            <div className={styles.featureCard} style={{ background: "white", borderRadius: 24, overflow: "hidden", padding: 0 }}>
              <div style={{ background: "linear-gradient(135deg, #fff4e6 0%, #ffe8cc 100%)", padding: "32px 28px 20px", display: "flex", justifyContent: "center" }}>
                <svg width="120" height="90" viewBox="0 0 120 90" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <rect x="10" y="18" width="80" height="62" rx="8" fill="white" stroke={COLORS.mid} strokeWidth="2" />
                  <rect x="10" y="18" width="80" height="20" rx="8" fill={COLORS.accent} />
                  <rect x="10" y="30" width="80" height="8" fill={COLORS.accent} />
                  <circle cx="30" cy="14" r="5" fill="white" stroke={COLORS.accent} strokeWidth="2" />
                  <circle cx="70" cy="14" r="5" fill="white" stroke={COLORS.accent} strokeWidth="2" />
                  {[28, 44, 60, 76].map(x => [46, 58, 68].map(y => (
                    <rect key={`${x}-${y}`} x={x - 4} y={y - 4} width="8" height="8" rx="2" fill={x === 28 && y === 46 ? COLORS.accent : COLORS.surface} />
                  )))}
                  <path d="M88 55 L98 55 L100 45 L104 65 L108 50 L112 55 L120 55" stroke={COLORS.primary} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                  <circle cx="104" cy="28" r="3" fill={COLORS.accent} />
                  <path d="M97 22 Q104 15 111 22" stroke={COLORS.accent} strokeWidth="2" strokeLinecap="round" fill="none" />
                  <path d="M93 18 Q104 9 115 18" stroke={COLORS.mid} strokeWidth="1.5" strokeLinecap="round" fill="none" />
                </svg>
              </div>
              <div style={{ padding: "20px 28px 28px" }}>
                <div style={{ width: 40, height: 40, borderRadius: 12, background: COLORS.accent, display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 14 }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                    <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>
                <h3 style={{ fontSize: 16, fontWeight: 700, color: COLORS.dark, marginBottom: 8 }}>Live Without Refreshing</h3>
                <p style={{ fontSize: 14, color: COLORS.textMuted, lineHeight: 1.65 }}>Every event added by any member appears instantly on everyone's calendar. No need to reload — the team always sees the same view.</p>
              </div>
            </div>

            {/* Card 2 — Who Scheduled */}
            <div className={styles.featureCard} style={{ background: "white", borderRadius: 24, overflow: "hidden", padding: 0 }}>
              <div style={{ background: "linear-gradient(135deg, #e8f0fe 0%, #c7d9fd 100%)", padding: "32px 28px 20px", display: "flex", justifyContent: "center" }}>
                <svg width="120" height="90" viewBox="0 0 120 90" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <circle cx="40" cy="45" r="18" fill="#bfdbfe" stroke="white" strokeWidth="3" />
                  <circle cx="40" cy="38" r="7" fill="#3b82f6" />
                  <path d="M25 58 Q40 50 55 58" fill="#3b82f6" />
                  <circle cx="65" cy="45" r="18" fill="#dbeafe" stroke="white" strokeWidth="3" />
                  <circle cx="65" cy="38" r="7" fill="#93c5fd" />
                  <path d="M50 58 Q65 50 80 58" fill="#93c5fd" />
                  <circle cx="90" cy="45" r="18" fill="#eff6ff" stroke="white" strokeWidth="3" />
                  <circle cx="90" cy="38" r="7" fill="#bfdbfe" />
                  <path d="M75 58 Q90 50 105 58" fill="#bfdbfe" />
                  <rect x="22" y="68" width="36" height="14" rx="7" fill="#3b82f6" />
                  <rect x="47" y="68" width="36" height="14" rx="7" fill="#93c5fd" />
                  <rect x="72" y="68" width="36" height="14" rx="7" fill="#bfdbfe" />
                  <circle cx="52" cy="30" r="7" fill="#22c55e" stroke="white" strokeWidth="2" />
                  <path d="M48 30 L51 33 L57 27" stroke="white" strokeWidth="2" strokeLinecap="round" />
                </svg>
              </div>
              <div style={{ padding: "20px 28px 28px" }}>
                <div style={{ width: 40, height: 40, borderRadius: 12, background: "#3b82f6", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 14 }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" stroke="white" strokeWidth="2" strokeLinecap="round" />
                    <circle cx="9" cy="7" r="4" stroke="white" strokeWidth="2" />
                    <path d="M23 21v-2a4 4 0 0 0-3-3.87" stroke="white" strokeWidth="2" strokeLinecap="round" />
                    <path d="M16 3.13a4 4 0 0 1 0 7.75" stroke="white" strokeWidth="2" strokeLinecap="round" />
                  </svg>
                </div>
                <h3 style={{ fontSize: 16, fontWeight: 700, color: COLORS.dark, marginBottom: 8 }}>Know Who Scheduled What</h3>
                <p style={{ fontSize: 14, color: COLORS.textMuted, lineHeight: 1.65 }}>Every event card shows the name and photo of the person who created it. No more guessing who added that FDP or Career Fair.</p>
              </div>
            </div>

            {/* Card 3 — One Calendar */}
            <div className={styles.featureCard} style={{ background: "white", borderRadius: 24, overflow: "hidden", padding: 0 }}>
              <div style={{ background: "linear-gradient(135deg, #f3e8ff 0%, #e4ccfd 100%)", padding: "32px 28px 20px", display: "flex", justifyContent: "center" }}>
                <svg width="120" height="90" viewBox="0 0 120 90" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <rect x="12" y="35" width="32" height="20" rx="10" fill="#a78bfa" stroke="white" strokeWidth="2" />
                  <rect x="12" y="35" width="32" height="20" rx="10" fill="none" stroke="#7c3aed" strokeWidth="1.5" />
                  <rect x="76" y="35" width="32" height="20" rx="10" fill="#c4b5fd" stroke="white" strokeWidth="2" />
                  <rect x="76" y="35" width="32" height="20" rx="10" fill="none" stroke="#7c3aed" strokeWidth="1.5" />
                  <rect x="40" y="40" width="40" height="10" rx="0" fill="#ddd6fe" />
                  <rect x="50" y="32" width="20" height="26" rx="6" fill="#8b5cf6" />
                  <rect x="55" y="25" width="10" height="14" rx="5" fill="none" stroke="#8b5cf6" strokeWidth="3" />
                  <circle cx="60" cy="48" r="3" fill="white" />
                  <rect x="59" y="48" width="2" height="5" rx="1" fill="white" />
                  <circle cx="20" cy="20" r="5" fill="#c4b5fd" opacity="0.7" />
                  <circle cx="100" cy="20" r="4" fill="#a78bfa" opacity="0.6" />
                  <circle cx="60" cy="80" r="4" fill="#ddd6fe" opacity="0.8" />
                  <circle cx="15" cy="72" r="3" fill="#c4b5fd" opacity="0.5" />
                  <circle cx="105" cy="70" r="3" fill="#a78bfa" opacity="0.5" />
                </svg>
              </div>
              <div style={{ padding: "20px 28px 28px" }}>
                <div style={{ width: 40, height: 40, borderRadius: 12, background: "#8b5cf6", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 14 }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                    <rect x="3" y="4" width="18" height="17" rx="3" stroke="white" strokeWidth="2" />
                    <path d="M3 9h18" stroke="white" strokeWidth="2" />
                    <path d="M8 2v4M16 2v4" stroke="white" strokeWidth="2" strokeLinecap="round" />
                    <circle cx="12" cy="15" r="2" fill="white" />
                  </svg>
                </div>
                <h3 style={{ fontSize: 16, fontWeight: 700, color: COLORS.dark, marginBottom: 8 }}>One Calendar, One Team</h3>
                <p style={{ fontSize: 14, color: COLORS.textMuted, lineHeight: 1.65 }}>Join via a simple invite link — no complicated setup. The admin controls access, and everyone works from a single shared view.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section style={{ background: COLORS.bg, padding: "80px 48px" }}>
        <div style={{ maxWidth: 1000, margin: "0 auto" }}>
          <div style={{ textAlign: "center", marginBottom: 56 }}>
            <h2 style={{
              fontFamily: "'DM Serif Display', serif",
              fontSize: 36, color: COLORS.dark, fontWeight: 400, marginBottom: 12,
            }}>
              Up and Running in Minutes
            </h2>
            <p style={{ color: COLORS.textMuted, fontSize: 15 }}>
              No onboarding calls. No complicated settings. Just three steps.
            </p>
          </div>

          <div className={styles.howItWorks} style={{ position: "relative", display: "flex", alignItems: "flex-start", gap: 0 }}>
            <div style={{
              position: "absolute",
              top: 28, left: "calc(16.66% + 0px)", right: "calc(16.66% + 0px)",
              height: 2,
              background: `linear-gradient(90deg, ${COLORS.mid}, ${COLORS.surface})`,
              zIndex: 0,
            }} />

            {[
              {
                step: "01",
                title: "Get Your Invite",
                desc: "Your team admin shares a unique invite link. Click it and sign in with your Google account — that's your access.",
                icon: (
                  <svg width="26" height="26" viewBox="0 0 24 24" fill="none">
                    <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" stroke="white" strokeWidth="2" strokeLinecap="round" />
                    <path d="M22 6l-10 7L2 6" stroke="white" strokeWidth="2" strokeLinecap="round" />
                  </svg>
                ),
                color: COLORS.accent,
              },
              {
                step: "02",
                title: "Join the Calendar",
                desc: "You're instantly added to the shared workspace. Everyone on the team sees the same events in real time — no setup needed.",
                icon: (
                  <svg width="26" height="26" viewBox="0 0 24 24" fill="none">
                    <rect x="3" y="4" width="18" height="17" rx="3" stroke="white" strokeWidth="2" />
                    <path d="M3 9h18" stroke="white" strokeWidth="2" />
                    <path d="M8 2v4M16 2v4" stroke="white" strokeWidth="2" strokeLinecap="round" />
                    <path d="M8 14l3 3 5-5" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                ),
                color: "#3b82f6",
              },
              {
                step: "03",
                title: "Add & Track Events",
                desc: "Create events with a click. Every entry is attributed to you so the team always knows who scheduled what and when.",
                icon: (
                  <svg width="26" height="26" viewBox="0 0 24 24" fill="none">
                    <circle cx="12" cy="12" r="9" stroke="white" strokeWidth="2" />
                    <path d="M12 8v4l3 3" stroke="white" strokeWidth="2" strokeLinecap="round" />
                  </svg>
                ),
                color: "#8b5cf6",
              },
            ].map((s, i) => (
              <div key={i} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", padding: "0 20px", position: "relative", zIndex: 1 }}>
                <div style={{
                  width: 56, height: 56, borderRadius: "50%",
                  background: s.color,
                  display: "flex", alignItems: "center", justifyContent: "center",
                  marginBottom: 20,
                  boxShadow: `0 8px 24px ${s.color}44`,
                  border: "3px solid white",
                }}>
                  {s.icon}
                </div>
                <div style={{ fontSize: 11, fontWeight: 700, color: s.color, letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: 8 }}>
                  Step {s.step}
                </div>
                <h3 style={{ fontSize: 17, fontWeight: 700, color: COLORS.dark, marginBottom: 10 }}>{s.title}</h3>
                <p style={{ fontSize: 14, color: COLORS.textMuted, lineHeight: 1.65 }}>{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section style={{ background: COLORS.surface, padding: "80px 48px" }}>
        <div style={{ maxWidth: 780, margin: "0 auto" }}>
          <div style={{
            background: `linear-gradient(135deg, ${COLORS.accent} 0%, ${COLORS.primary} 100%)`,
            borderRadius: 28,
            padding: "56px 48px",
            textAlign: "center",
            position: "relative",
            overflow: "hidden",
          }}>
            <div style={{ position: "absolute", inset: 0, zIndex: 0, opacity: 0.08, backgroundImage: "radial-gradient(circle, white 1.5px, transparent 1.5px)", backgroundSize: "24px 24px" }} />
            <div style={{ position: "absolute", top: -40, right: -40, width: 160, height: 160, borderRadius: "50%", background: "rgba(255,255,255,0.12)", zIndex: 0 }} />
            <div style={{ position: "absolute", bottom: -30, left: -30, width: 120, height: 120, borderRadius: "50%", background: "rgba(255,255,255,0.08)", zIndex: 0 }} />

            <div style={{ position: "relative", zIndex: 1 }}>
              <h2 style={{ fontFamily: "'DM Serif Display', serif", fontSize: 38, fontWeight: 400, color: "white", marginBottom: 14, lineHeight: 1.2 }}>
                Ready to get your team on the same page?
              </h2>
              <p style={{ color: "rgba(255,255,255,0.82)", fontSize: 16, marginBottom: 36, lineHeight: 1.6 }}>
                Sign in with your Google account to get started. Access is by invitation only.
              </p>
              <button
                onClick={loginWithGoogle}
                style={{
                  background: "white",
                  color: COLORS.accent,
                  border: "none",
                  padding: "16px 36px",
                  borderRadius: 50,
                  fontFamily: "'DM Sans', sans-serif",
                  fontSize: 16,
                  fontWeight: 700,
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 10,
                  boxShadow: "0 8px 32px rgba(0,0,0,0.15)",
                  transition: "all 0.2s ease",
                  marginBottom: 28,
                }}
                onMouseEnter={e => { e.currentTarget.style.transform = "translateY(-2px)"; e.currentTarget.style.boxShadow = "0 14px 40px rgba(0,0,0,0.2)" }}
                onMouseLeave={e => { e.currentTarget.style.transform = "translateY(0)"; e.currentTarget.style.boxShadow = "0 8px 32px rgba(0,0,0,0.15)" }}
              >
                <GoogleIcon />
                Get Started with Google
              </button>

              <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}>
                {["🔒 Invite-only access", "🚫 No ads, ever", "⚡ Free for your team"].map((label, i) => (
                  <span key={i} style={{
                    background: "rgba(255,255,255,0.2)",
                    color: "white",
                    borderRadius: 50,
                    padding: "5px 14px",
                    fontSize: 12,
                    fontWeight: 500,
                    backdropFilter: "blur(6px)",
                    border: "1px solid rgba(255,255,255,0.25)",
                  }}>
                    {label}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer style={{ borderTop: `1px solid ${COLORS.mid}`, padding: "24px 48px", background: COLORS.surface }}>
        <div className={styles.footerInner} style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{ width: 30, height: 30, background: COLORS.accent, borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center" }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
                <rect x="3" y="4" width="18" height="17" rx="3" stroke="white" strokeWidth="2" />
                <path d="M3 9h18" stroke="white" strokeWidth="2" />
                <path d="M8 2v4M16 2v4" stroke="white" strokeWidth="2" strokeLinecap="round" />
              </svg>
            </div>
            <span style={{ fontWeight: 700, fontSize: 15, color: COLORS.dark, fontFamily: "'DM Serif Display', serif" }}>
              Kallen
            </span>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", justifyContent: "center" }}>
            <span style={{ fontSize: 13, color: COLORS.textMuted }}>Created by Jammil Epistola</span>
            <a
              href="https://www.linkedin.com/in/jammil-epistola-682b0b3a1/"
              target="_blank"
              rel="noopener noreferrer"
              className={styles.linkedinLink}
              title="LinkedIn Profile"
            >
              <LinkedInIcon />
              LinkedIn
            </a>
          </div>

          <span style={{ fontSize: 13, color: COLORS.textMuted }}>© 2026 Kallen</span>
        </div>
      </footer>
    </div>
  )
}

export default Home