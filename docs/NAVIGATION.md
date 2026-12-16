# Focumori — Navigation Architecture

## 1. Route Tree (`src/app/`)

```text
src/app/
├── _layout.tsx               # Root Stack + SafeAreaProvider + startup bootstrap
├── index.tsx                 # Startup gate: branded loading, retryable error, or Redirect
├── onboarding.tsx            # 3-step first-run onboarding (persisted via AsyncStorage)
├── (tabs)/
│   ├── _layout.tsx           # 5-tab bottom navigator with illustrated icons & safe areas
│   ├── focus.tsx             # Primary Focus screen
│   ├── garden.tsx            # Primary Garden screen
│   ├── collection.tsx        # Primary Collection screen
│   ├── statistics.tsx        # Primary Statistics screen
│   └── profile.tsx           # Primary Profile screen
├── shop.tsx                  # Garden Shop (preview)
├── rewards.tsx               # Daily Goals & Rewards (preview)
├── achievements.tsx          # Achievements (locked previews)
├── settings.tsx              # Functional persisted Settings
├── plant/
│   └── [id].tsx              # Plant Details with invalid-ID recovery
└── dev-asset-review.tsx      # DEV-only prototype asset review
```

## 2. Startup Flow

1. Root layout (`src/app/_layout.tsx`) mounts and invokes `bootstrapApplication()` once.
2. `src/app/index.tsx` displays the branded loading state while SQLite initializes, migrations run, default seed data is verified, Zustand stores hydrate, and `onboarding_completed` is read from AsyncStorage.
3. If initialization fails, `index.tsx` displays a recoverable `ErrorState` with a Retry button (no blocking native alerts).
4. Once `status === 'ready'`, `resolveInitialRoute(status, onboardingCompleted)` returns:
   - `/onboarding` for first-time users (`onboardingCompleted === false`).
   - `/(tabs)/focus` for returning users (`onboardingCompleted === true`).
5. `index.tsx` renders `<Redirect href={initialRoute} />`, preventing flickering and redirect loops.
6. Completing or skipping onboarding persists `onboarding_completed = true` in AsyncStorage and calls `router.replace('/(tabs)/focus')`, ensuring Android hardware back does not return to onboarding.

## 3. Tab & Stack Behavior

- **Five Primary Tabs:** `Focus`, `Garden`, `Collection`, `Statistics`, `Profile`.
- **State Preservation:** Switching tabs does not re-initialize SQLite or reset Zustand domain state (`lazy: true` keeps tab screens lightweight).
- **Android Hardware Back:** Secondary stack routes (`shop`, `rewards`, `achievements`, `settings`, `plant/[id]`, `dev-asset-review`) pop cleanly back to the originating tab.
- **DEV Diagnostics Isolation:** Database diagnostics and `/dev-asset-review` are accessible only in `__DEV__` mode inside the Profile screen's Development Tools modal and are hidden from production builds.
