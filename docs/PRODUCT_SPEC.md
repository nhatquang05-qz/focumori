# Focumori — Product Specification

## 1. Product Vision

**Name:** Focumori  
**Slogan:** *Every minute grows a little world.*

Focumori turns focused work into a calm, rewarding, and tangible creative ritual. Instead of harsh productivity trackers or noisy gamification, Focumori pairs a distraction-free focus timer with a cozy, living garden that grows alongside the user's daily habits. Every completed focus session nurtures plants, unlocks nature-inspired decorations, and expands a personal sanctuary that belongs entirely to the user.

## 2. Target Users

- **Students** seeking a gentle, motivating study timer without distracting feeds or social pressure.
- **Knowledge workers & freelancers** looking to structure deep-work blocks and track daily focus consistency.
- **Cozy-game enthusiasts** who enjoy low-stress collection, garden customization, and calm visual progression.
- **Mobile-first Android users** who need a reliable, fast, offline-capable focus companion.

## 3. Core Gameplay Loop

1. **Choose a Focus Intention:** Select a focus duration, optional tag/task, and a seed/plant to nurture.
2. **Focus Without Distractions:** Run the focus session while the plant progresses through growth stages. No ads or disruptive interruptions appear during active focus.
3. **Complete & Harvest:** Finishing a session matures the plant, logs focus minutes, updates streaks, and awards in-game currency.
4. **Cultivate the Garden:** Place grown plants and unlocked decorations into the personal garden, expanding a cozy miniature world over time.
5. **Reflect & Return:** Review focus statistics, discover new species in the collection, and unlock new items in the shop to fuel the next session.

## 4. MVP Scope

The initial commercial MVP focuses on a polished, completely offline Android experience:

- **Focus Timer:** Customizable focus sessions (countdown / Pomodoro-style presets), pause/abandon rules, completion summary, and local notifications.
- **Cozy Garden:** Personal garden canvas where earned plants and decorations can be placed, arranged, and admired.
- **Plant Growth & Collection:** Curated starter catalog of plants and decorations with clear growth stages and discovery tracking.
- **Progression & Economy:** Offline soft currency earned from completed focus sessions, daily streaks, and a local shop for unlocking new items.
- **Productivity Basics:** Session tags/categories and clear daily/weekly/monthly focus statistics.
- **Settings & Accessibility:** Light/dark theme support, gentle audio/haptic toggles, and portrait-first responsive layouts.
- **Ethical Monetization:** Non-intrusive Google AdMob integration (never during active focus sessions) introduced in the dedicated monetization phase.

### Explicitly Excluded from MVP

- User authentication or account creation.
- Cloud backend, server sync, or external paid APIs.
- Multiplayer, leaderboards, or social feeds.

## 5. Future Features (Post-MVP)

- Optional cloud backup and cross-device synchronization.
- iOS release parity and platform-specific polish (widgets, Live Activities).
- Expanded garden biomes, seasonal weather, and time-of-day ambiance.
- Ambient focus soundscapes and customizable audio mixer.
- Deeper productivity tools (recurring goals, task lists, calendar exports).
- Seasonal events, rare botanical collections, and localization for additional languages.

## 6. Monetization Principles

- **Focus-First Integrity:** Advertisements must **never** be displayed during an active focus session or disrupt deep work.
- **Non-Predatory Design:** Core focus and garden progression remain genuinely enjoyable for free users.
- **Opt-In Value:** Prioritize optional rewarded ads (e.g., bonus seeds/currency after a session) and tasteful, low-frequency placements only at natural transition points.
- **No Paid External API Dependencies:** Keep operating costs minimal so the product remains sustainable offline.

## 7. Offline-First Requirements

- **100% Core Functionality Offline:** Focus sessions, garden editing, economy, shop unlocks, collection tracking, and statistics must work without an internet connection.
- **Local Source of Truth:** All user data is stored locally on the device using embedded persistence (planned SQLite).
- **Graceful Ad Degradation:** When offline, ad-related UI gracefully hides or disables without blocking any core user flow or throwing unhandled errors.
- **Zero Auth Friction:** Users can open Focumori and start their first focus session immediately with no sign-up wall.
