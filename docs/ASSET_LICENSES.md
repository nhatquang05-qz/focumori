# Focumori — Asset & Third-Party License Inventory

## 1. Visual Artwork (`assets/focumori/`)
- **Source:** Project-supplied Focumori prototype art pack (169 static PNGs registered in `assets/focumori/index.ts`).
- **Status:** Prototype integration assets; final production visual sign-off and replacement backlog tracked in `docs/ART_DIRECTION.md`.

## 2. Offline Audio Assets (`assets/audio/`)
- **Files (12 WAVs):** `cue-start.wav`, `cue-pause.wav`, `cue-complete.wav`, `cue-break.wav`, `ambient-rain.wav`, `ambient-forest.wav`, `ambient-river.wav`, `ambient-ocean.wav`, `ambient-fireplace.wav`, `ambient-wind.wav`, `ambient-white-noise.wav`, `ambient-brown-noise.wav`.
- **Source & License:** 100% locally synthesized procedural PCM WAV textures authored directly for Focumori (project-owned, MIT-compatible, zero third-party audio royalties).
- **Note:** Procedural ambient textures provide genuine, non-silent, loopable offline soundscapes. If studio field recordings are desired before commercial launch, replace these WAVs with licensed CC0/commercial recordings and update this inventory.

## 3. Typography
- **Current Fonts:** Platform system fonts (`sans-serif` on Android, `System` on iOS) with complete Vietnamese diacritic support and zero licensing risk.
- **Future Option:** Bundling OFL-licensed `Nunito` (with verified Vietnamese subset) can be added prior to store launch with its `OFL.txt` notice.

## 4. Key Third-Party Dependencies
- `expo`, `expo-router`, `expo-sqlite`, `expo-notifications`, `expo-audio`, `expo-haptics`, `expo-keep-awake`, `expo-file-system`, `expo-sharing`, `expo-document-picker`, `expo-image`, `expo-splash-screen` — MIT License
- `react`, `react-dom`, `react-native` — MIT License
- `zustand` — MIT License
- `@react-native-async-storage/async-storage` — MIT License
- `react-native-reanimated`, `react-native-gesture-handler`, `react-native-safe-area-context`, `react-native-screens` — MIT License
