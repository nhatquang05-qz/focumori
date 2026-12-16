export interface NotificationPermissionResult {
  granted: boolean;
  canAskAgain: boolean;
}

export interface NotificationsAdapter {
  getPermissionsAsync(): Promise<NotificationPermissionResult>;
  requestPermissionsAsync(): Promise<NotificationPermissionResult>;
  scheduleSecondsAsync(input: {
    title: string;
    body: string;
    seconds: number;
    tag?: string;
  }): Promise<string | null>;
  scheduleDailyAsync(input: {
    title: string;
    body: string;
    hour: number;
    minute: number;
  }): Promise<string | null>;
  cancelAsync(notificationId: string): Promise<void>;
  cancelAllAsync(): Promise<void>;
}

let customAdapter: NotificationsAdapter | null = null;
let channelConfigured = false;

export function setNotificationsAdapter(
  adapter: NotificationsAdapter | null,
): void {
  customAdapter = adapter;
}

async function getExpoNotifications() {
  return import('expo-notifications');
}

async function ensureAndroidChannel(): Promise<void> {
  if (channelConfigured) {
    return;
  }
  try {
    const { Platform } = await import('react-native');
    if (Platform.OS !== 'android') {
      return;
    }
    const Notifications = await getExpoNotifications();
    await Notifications.setNotificationChannelAsync('focumori-timer', {
      name: 'Focus Timer',
      importance: Notifications.AndroidImportance.HIGH,
      sound: 'default',
      vibrationPattern: [0, 200, 100, 200],
    });
    channelConfigured = true;
  } catch {
    // Non-fatal in Expo Go or unsupported runtimes.
  }
}

async function getActiveAdapter(): Promise<NotificationsAdapter> {
  if (customAdapter) {
    return customAdapter;
  }

  return {
    async getPermissionsAsync() {
      try {
        const Notifications = await getExpoNotifications();
        const res = await Notifications.getPermissionsAsync();
        return {
          granted: res.status === 'granted',
          canAskAgain: res.canAskAgain ?? true,
        };
      } catch {
        return { granted: false, canAskAgain: false };
      }
    },
    async requestPermissionsAsync() {
      try {
        const Notifications = await getExpoNotifications();
        await ensureAndroidChannel();
        const res = await Notifications.requestPermissionsAsync();
        return {
          granted: res.status === 'granted',
          canAskAgain: res.canAskAgain ?? false,
        };
      } catch {
        return { granted: false, canAskAgain: false };
      }
    },
    async scheduleSecondsAsync({ title, body, seconds }) {
      try {
        const Notifications = await getExpoNotifications();
        await ensureAndroidChannel();
        const safeSeconds = Math.max(1, Math.floor(seconds));
        return await Notifications.scheduleNotificationAsync({
          content: {
            title,
            body,
            sound: true,
          },
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
            seconds: safeSeconds,
            repeats: false,
          },
        });
      } catch {
        return null;
      }
    },
    async scheduleDailyAsync({ title, body, hour, minute }) {
      try {
        const Notifications = await getExpoNotifications();
        await ensureAndroidChannel();
        return await Notifications.scheduleNotificationAsync({
          content: {
            title,
            body,
            sound: true,
          },
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.DAILY,
            hour,
            minute,
          },
        });
      } catch {
        return null;
      }
    },
    async cancelAsync(notificationId: string) {
      try {
        const Notifications = await getExpoNotifications();
        await Notifications.cancelScheduledNotificationAsync(notificationId);
      } catch {
        // Ignore stale or already-delivered notification IDs.
      }
    },
    async cancelAllAsync() {
      try {
        const Notifications = await getExpoNotifications();
        await Notifications.cancelAllScheduledNotificationsAsync();
      } catch {
        // Ignore in unsupported environments.
      }
    },
  };
}

let activeDailyReminderId: string | null = null;
let activeBreakNotificationId: string | null = null;

/**
 * Contextually checks and requests notification permission without throwing.
 */
export async function ensureNotificationPermission(
  allowPrompt: boolean = true,
): Promise<boolean> {
  const adapter = await getActiveAdapter();
  const current = await adapter.getPermissionsAsync();
  if (current.granted) {
    return true;
  }
  if (!allowPrompt || !current.canAskAgain) {
    return false;
  }
  const requested = await adapter.requestPermissionsAsync();
  return requested.granted;
}

/**
 * Schedules a single best-effort local notification for focus completion.
 * Cancels any previously tracked notification ID first to prevent duplicates.
 */
export async function scheduleFocusCompletionNotification(options: {
  previousNotificationId?: string | null;
  remainingSeconds: number;
  title: string;
  body: string;
  enabled: boolean;
}): Promise<string | null> {
  const adapter = await getActiveAdapter();

  if (options.previousNotificationId) {
    await adapter.cancelAsync(options.previousNotificationId);
  }

  if (!options.enabled || options.remainingSeconds <= 0) {
    return null;
  }

  const granted = await ensureNotificationPermission(true);
  if (!granted) {
    return null;
  }

  return adapter.scheduleSecondsAsync({
    title: options.title,
    body: options.body,
    seconds: options.remainingSeconds,
  });
}

export async function cancelScheduledNotification(
  notificationId: string | null | undefined,
): Promise<void> {
  if (!notificationId) {
    return;
  }
  const adapter = await getActiveAdapter();
  await adapter.cancelAsync(notificationId);
}

export async function scheduleBreakCompletionNotification(options: {
  remainingSeconds: number;
  title: string;
  body: string;
  enabled: boolean;
}): Promise<string | null> {
  const adapter = await getActiveAdapter();
  if (activeBreakNotificationId) {
    await adapter.cancelAsync(activeBreakNotificationId);
    activeBreakNotificationId = null;
  }
  if (!options.enabled || options.remainingSeconds <= 0) {
    return null;
  }
  const granted = await ensureNotificationPermission(false);
  if (!granted) {
    return null;
  }
  const id = await adapter.scheduleSecondsAsync({
    title: options.title,
    body: options.body,
    seconds: options.remainingSeconds,
  });
  activeBreakNotificationId = id;
  return id;
}

export async function cancelBreakNotification(): Promise<void> {
  if (!activeBreakNotificationId) {
    return;
  }
  const adapter = await getActiveAdapter();
  await adapter.cancelAsync(activeBreakNotificationId);
  activeBreakNotificationId = null;
}

export async function configureDailyReminder(options: {
  timeHHMM: string | null;
  title: string;
  body: string;
  enabled: boolean;
}): Promise<string | null> {
  const adapter = await getActiveAdapter();
  if (activeDailyReminderId) {
    await adapter.cancelAsync(activeDailyReminderId);
    activeDailyReminderId = null;
  }

  if (!options.enabled || !options.timeHHMM) {
    return null;
  }

  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(options.timeHHMM.trim());
  if (!match) {
    return null;
  }

  const granted = await ensureNotificationPermission(true);
  if (!granted) {
    return null;
  }

  const hour = Number(match[1]);
  const minute = Number(match[2]);
  const id = await adapter.scheduleDailyAsync({
    title: options.title,
    body: options.body,
    hour,
    minute,
  });
  activeDailyReminderId = id;
  return id;
}

export async function cancelAllScheduledNotifications(): Promise<void> {
  const adapter = await getActiveAdapter();
  activeDailyReminderId = null;
  activeBreakNotificationId = null;
  await adapter.cancelAllAsync();
}
