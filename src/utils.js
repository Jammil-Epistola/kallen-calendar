// utils.js

export const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
]

export function formatDisplayDate(dateStr) {
  if (!dateStr) return ""

  const [y, m, d] = dateStr.split("-")

  return `${MONTHS[+m - 1]} ${parseInt(d)}, ${y}`
}