import type { AudioPlayer } from 'expo-audio';

export type SoundCueType = 'start' | 'pause' | 'complete' | 'break';

export type AmbientSoundId =
  | 'rain'
  | 'forest'
  | 'river'
  | 'ocean'
  | 'fireplace'
  | 'wind'
  | 'white-noise'
  | 'brown-noise';

export interface AmbientSoundTrack {
  id: AmbientSoundId;
  nameEn: string;
  nameVi: string;
  source: number;
}

const CUE_SOURCES: Record<SoundCueType, number> = {
  start: require('../../assets/audio/cue-start.wav'),
  pause: require('../../assets/audio/cue-pause.wav'),
  complete: require('../../assets/audio/cue-complete.wav'),
  break: require('../../assets/audio/cue-break.wav'),
};

export const AMBIENT_SOUND_TRACKS: readonly AmbientSoundTrack[] = [
  {
    id: 'rain',
    nameEn: 'Rain',
    nameVi: 'Tiếng mưa',
    source: require('../../assets/audio/ambient-rain.wav'),
  },
  {
    id: 'forest',
    nameEn: 'Forest',
    nameVi: 'Khu rừng',
    source: require('../../assets/audio/ambient-forest.wav'),
  },
  {
    id: 'river',
    nameEn: 'River',
    nameVi: 'Dòng suối',
    source: require('../../assets/audio/ambient-river.wav'),
  },
  {
    id: 'ocean',
    nameEn: 'Ocean',
    nameVi: 'Sóng biển',
    source: require('../../assets/audio/ambient-ocean.wav'),
  },
  {
    id: 'fireplace',
    nameEn: 'Fireplace',
    nameVi: 'Lò sưởi',
    source: require('../../assets/audio/ambient-fireplace.wav'),
  },
  {
    id: 'wind',
    nameEn: 'Gentle Wind',
    nameVi: 'Gió nhẹ',
    source: require('../../assets/audio/ambient-wind.wav'),
  },
  {
    id: 'white-noise',
    nameEn: 'White Noise',
    nameVi: 'Tiếng ồn trắng',
    source: require('../../assets/audio/ambient-white-noise.wav'),
  },
  {
    id: 'brown-noise',
    nameEn: 'Brown Noise',
    nameVi: 'Tiếng ồn nâu',
    source: require('../../assets/audio/ambient-brown-noise.wav'),
  },
] as const;

const MAX_SIMULTANEOUS_AMBIENT_TRACKS = 3;

let audioModeConfigured = false;
const activeAmbientPlayers = new Map<AmbientSoundId, AudioPlayer>();
let activeCuePlayer: AudioPlayer | null = null;
let keepAwakeActive = false;

async function ensureAudioMode(): Promise<void> {
  if (audioModeConfigured) {
    return;
  }
  try {
    const Audio = await import('expo-audio');
    await Audio.setAudioModeAsync({
      playsInSilentMode: false,
      shouldPlayInBackground: true,
      interruptionMode: 'mixWithOthers',
      allowsRecording: false,
    });
    audioModeConfigured = true;
  } catch {
    // Non-fatal in non-native environments.
  }
}

export async function playSoundCue(
  cue: SoundCueType,
  enabled: boolean,
): Promise<void> {
  if (!enabled) {
    return;
  }
  try {
    await ensureAudioMode();
    const Audio = await import('expo-audio');
    if (activeCuePlayer) {
      try {
        activeCuePlayer.remove();
      } catch {
        // Ignore cleanup errors on already-released players.
      }
      activeCuePlayer = null;
    }
    const player = Audio.createAudioPlayer(CUE_SOURCES[cue]);
    player.volume = 0.65;
    player.loop = false;
    activeCuePlayer = player;
    player.play();
  } catch {
    // Graceful no-op when audio hardware is unavailable.
  }
}

export async function triggerHaptic(
  kind: 'light' | 'medium' | 'success' | 'warning',
  enabled: boolean,
): Promise<void> {
  if (!enabled) {
    return;
  }
  try {
    const Haptics = await import('expo-haptics');
    if (kind === 'success') {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } else if (kind === 'warning') {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    } else if (kind === 'medium') {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    } else {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  } catch {
    // Graceful no-op on platforms without haptics.
  }
}

export async function setAmbientTracksPlaying(
  trackIds: readonly AmbientSoundId[],
  volume: number,
  enabled: boolean,
): Promise<void> {
  const safeVolume = Math.max(0, Math.min(1, volume));
  const desired = enabled
    ? trackIds.slice(0, MAX_SIMULTANEOUS_AMBIENT_TRACKS)
    : [];
  const desiredSet = new Set(desired);

  // Stop and release tracks that are no longer selected
  for (const [id, player] of activeAmbientPlayers.entries()) {
    if (!desiredSet.has(id)) {
      try {
        player.pause();
        player.remove();
      } catch {
        // Ignore release errors.
      }
      activeAmbientPlayers.delete(id);
    }
  }

  if (desired.length === 0) {
    return;
  }

  try {
    await ensureAudioMode();
    const Audio = await import('expo-audio');
    for (const id of desired) {
      const existing = activeAmbientPlayers.get(id);
      if (existing) {
        existing.volume = safeVolume;
        existing.play();
        continue;
      }
      const track = AMBIENT_SOUND_TRACKS.find((item) => item.id === id);
      if (!track) continue;
      const player = Audio.createAudioPlayer(track.source);
      player.loop = true;
      player.volume = safeVolume;
      activeAmbientPlayers.set(id, player);
      player.play();
    }
  } catch {
    // Graceful no-op in non-native environments.
  }
}

export function setAmbientVolume(volume: number): void {
  const safeVolume = Math.max(0, Math.min(1, volume));
  for (const player of activeAmbientPlayers.values()) {
    try {
      player.volume = safeVolume;
    } catch {
      // Ignore disposed player errors.
    }
  }
}

export function pauseAllAmbientSounds(): void {
  for (const player of activeAmbientPlayers.values()) {
    try {
      player.pause();
    } catch {
      // Ignore disposed player errors.
    }
  }
}

export function stopAndReleaseAllAudio(): void {
  for (const player of activeAmbientPlayers.values()) {
    try {
      player.pause();
      player.remove();
    } catch {
      // Ignore.
    }
  }
  activeAmbientPlayers.clear();

  if (activeCuePlayer) {
    try {
      activeCuePlayer.remove();
    } catch {
      // Ignore.
    }
    activeCuePlayer = null;
  }
}

export async function setFocusKeepAwake(active: boolean): Promise<void> {
  if (active === keepAwakeActive) {
    return;
  }
  try {
    const KeepAwake = await import('expo-keep-awake');
    if (active) {
      await KeepAwake.activateKeepAwakeAsync('focumori-focus');
    } else {
      await KeepAwake.deactivateKeepAwake('focumori-focus');
    }
    keepAwakeActive = active;
  } catch {
    keepAwakeActive = false;
  }
}
