// constants.js

export const EVENT_TYPES = [
  { value: "all", label: "All Events", dot: "#7A6A5A" },
  { value: "exploratory", label: "Exploratory Meeting", dot: "#7C3AED" },
  { value: "alignment", label: "Alignment Meeting", dot: "#2563EB" },
  { value: "fdp", label: "FDP", dot: "#D97706" },
  { value: "careerfair", label: "Career Fair", dot: "#B45309" },
  { value: "internal", label: "Internal Meeting", dot: "#15803D" },
]

export const STATUS_STYLE = {
  upcoming: { bg: "#EBF4FF", color: "#2563EB" },
  ongoing: { bg: "#ECFDF5", color: "#15803D" },
  past: { bg: "#F5F3F0", color: "#7A6A5A" },
}