# Focumori — Monetization Next Phase Handoff (Future Phase 6)

> **Important:** Zero advertising SDKs, consent SDKs, tracking libraries, or real-money billing code exist in Mega Phase 3.0. This document outlines clean future integration points only.

## Core Focus-First Policy
- **Never** display banners, interstitials, or app-open ads during an active focus session, full-screen focus mode, or break countdown.
- Core focus, garden building, 20-species progression, statistics, and backup/restore must remain 100% playable offline and ad-free.

## Recommended Future Google AdMob Integration Points
1. **Post-Session Optional Rewarded Ad (`FocusSessionSummary`):**
   - Opt-in button ("Watch short ad for +50% bonus Leaf") shown only when online and after base rewards are already durably committed in SQLite.
   - Uses a deterministic idempotency key `ad_bonus:<sessionId>` in `wallet_transactions` to prevent double payouts.
2. **Daily Check-In Bonus (`src/app/rewards.tsx`):**
   - Optional rewarded ad to claim a small bonus Leaf/Dew top-up once per day (`ad_daily:<date>`).
3. **Shop Refresh / Extra Dew (`src/app/shop.tsx`):**
   - Optional rewarded ad cap (e.g., max 2/day) for bonus Leaf.

## Technical Prerequisites for Future Monetization Phase
- Install `react-native-google-mobile-ads` via `npx expo install` and transition from Expo Go to Expo Development Builds (`eas build --profile development`).
- Integrate Google UMP consent flow (GDPR/EEA compliance) and update Google Play Data Safety & Privacy Policy declarations before release.
- Wrap all ad UI behind an offline-safe `src/services/ads-service.ts` adapter that hides ad buttons gracefully when offline or when ad fill fails.
