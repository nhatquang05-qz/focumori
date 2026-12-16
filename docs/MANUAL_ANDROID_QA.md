# Focumori — Manual Android QA Checklist

Execute on at least one compact Android phone (e.g., 360dp width) and one tall Android phone (Android 12+) using a preview APK or development build.

## 1. Startup, Onboarding & Navigation
- [ ] Cold start shows branded loading state -> routes first-time user to 3-step onboarding.
- [ ] Completing or skipping onboarding routes to Focus; force-killing and reopening skips onboarding.
- [ ] Switching across all 5 tabs (`Focus`, `Garden`, `Collection`, `Stats`, `Profile`) preserves state with zero flicker.
- [ ] Android hardware back button pops secondary screens (`Shop`, `Rewards`, `Achievements`, `History`, `Settings`, `Plant Details`) cleanly.

## 2. Focus Engine, Notifications & Audio
- [ ] Start 15/25/50/90m, Custom, and Stopwatch sessions; verify configuration locks while running.
- [ ] Pause -> wait 30s -> Resume: verify paused time is excluded from elapsed/remaining time.
- [ ] Background app for 2+ minutes and return: verify remaining time reconciles immediately.
- [ ] Force-kill app mid-session and reopen: verify running/paused session restores or expired session completes once with rewards.
- [ ] Test local completion notification delivery (allow & deny permission flows).
- [ ] Test Start/Pause/Complete chimes, Haptics toggle, Ambient Sound mixer (1–3 tracks), Volume controls, and Keep-Awake toggle.
- [ ] Enter and exit Distraction-Free Full Screen mode.
- [ ] Switch tabs while focusing and verify `ActiveSessionBanner` appears and returns to Focus when tapped.

## 3. Rewards, Economy, Garden, Shop & Collection
- [ ] Complete an eligible (>=5m) session -> verify Leaf, EXP, level-up (if triggered), and 1 mature plant are awarded once.
- [ ] Open `Garden`, pan with 1 finger, pinch-to-zoom, double-tap to reset camera.
- [ ] Enter `Edit` mode, open `Inventory`, place starter bench/lantern/stone and earned plant, verify multi-tile collision rejection, move, rotate (symmetric only), and store back to inventory.
- [ ] Open `Shop`, unlock a plant species and buy a decoration; verify Leaf/Dew deduction, Wallet Ledger entry, and immediate availability.
- [ ] Open `Rewards` and `Achievements`: claim Day 1 login, completed daily mission, and unlocked achievement; verify no double-claim after restart.

## 4. Productivity, Settings, Backup & Localization
- [ ] Create, archive, and restore a custom Focus Category in Settings.
- [ ] Switch Language (`English` <-> `Tiếng Việt`) and Theme (`System` / `Light` / `Dark`); inspect long Vietnamese labels for wrapping/truncation.
- [ ] Export local JSON backup via system share sheet, reset all data, then restore from the exported JSON and verify full recovery.

## 5. Native Launcher Icon & Splash (Development/Preview Build Only)
- [ ] Verify Android adaptive icon safe zone, themed monochrome icon, and Android 12+ circular splash icon in an installed APK/AAB (not Expo Go).
