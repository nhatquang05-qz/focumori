# Focumori — Notifications, Audio, Haptics & Keep-Awake

## 1. Local Notifications (`src/services/notifications-service.ts`)
- Uses `expo-notifications` (`~58.1.11`) with zero push notification server dependency.
- Permissions are requested contextually when scheduling a focus timer or enabling a daily reminder. Permission denial degrades gracefully (returns `null`, never blocks the timer).
- Only one completion notification is scheduled per active timer; pausing or cancelling cancels the tracked notification ID, and resuming schedules a fresh one for the remaining duration.
- **Android OS Limitations:** Android Doze mode, battery optimization, or user force-stopping the app may delay or suppress local notifications. Focumori uses best-effort `TIME_INTERVAL` / `DAILY` triggers rather than restricted `USE_EXACT_ALARM` permissions, and never claims JS intervals execute while Android suspends the process.

## 2. Sound Effects, Ambient Mixer & Haptics (`src/services/audio-service.ts`)
- Uses `expo-audio` (`~58.0.12`), `expo-haptics` (`~58.0.8`), and `expo-keep-awake` (`~58.0.4`).
- **Zero Microphone Permission:** `app.json` explicitly configures `expo-audio` with `microphonePermission: false`, `recordAudioAndroid: false`, and `enableBackgroundRecording: false`.
- **Audio Focus:** Configured with `interruptionMode: 'mixWithOthers'` and `allowsRecording: false`.
- **Offline Audio Assets (`assets/audio/*.wav`):**
  - 4 gentle synthesized cues: `cue-start.wav`, `cue-pause.wav`, `cue-complete.wav`, `cue-break.wav`.
  - 8 loopable procedural ambient textures: `rain`, `forest`, `river`, `ocean`, `fireplace`, `wind`, `white-noise`, `brown-noise` (up to 3 simultaneous tracks in the lightweight mixer, volume persisted in `user_settings.ambient_volume`, paused/released cleanly when inactive).
- All 12 WAV files are locally generated project-authored assets (see `docs/ASSET_LICENSES.md`).
