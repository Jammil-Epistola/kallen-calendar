/**
 * changelog.js — Kallen Update Log
 *
 * To add a new release, prepend a new object to the top of the CHANGELOG array.
 * Each entry supports:
 *   version  — string  e.g. "v1.2.0"
 *   date     — string  e.g. "May 15, 2026"
 *   sections — array of { type, items[] }
 *              type: "Feature" | "Improvement" | "Bug Fix"
 *              items: array of strings (each becomes one bullet)
 */

export const CHANGELOG = [
  {
    version: "v1.2.0",
    date: "May 15, 2026",
    sections: [
      {
        type: "Feature",
        items: [
          "Added Update Log button in the navbar — you're reading it now.",
          "Changelog is now driven by a separate config file for easy dev edits.",
        ],
      },
      {
        type: "Improvement",
        items: [
          "Navbar now scrolls gracefully with blur + shadow on scroll.",
          "Hero carousel pause/play button now meets WCAG 2.2.2 requirements.",
        ],
      },
    ],
  },
  {
    version: "v1.1.0",
    date: "May 1, 2026",
    sections: [
      {
        type: "Feature",
        items: [
          "Real-time calendar sync — events appear instantly for all members.",
          "Event cards now display the creator's name and profile photo.",
        ],
      },
      {
        type: "Bug Fix",
        items: [
          "Fixed invite link expiry not resetting on admin re-generate.",
          "Resolved double-render flicker on calendar month navigation.",
        ],
      },
    ],
  },
  {
    version: "v1.0.0",
    date: "April 15, 2026",
    sections: [
      {
        type: "Feature",
        items: [
          "Initial launch of Kallen — shared team calendar for Wadhwani Skilling PH.",
          "Google SSO authentication via Firebase.",
          "Admin panel for managing team members and invite links.",
          "Recurring events support.",
        ],
      },
    ],
  },
]

/** Latest version string — used for the navbar badge label. */
export const LATEST_VERSION = CHANGELOG[0].version