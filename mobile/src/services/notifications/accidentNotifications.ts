import * as Notifications from 'expo-notifications';

export type AccidentNotification = {
  category: string;
  description: string;
  severity: 'low' | 'medium' | 'high';
};

// ขออนุญาตการแจ้งเตือน
async function requestNotificationPermission(): Promise<boolean> {
  const { status } = await Notifications.getPermissionsAsync();

  if (status === 'granted') {
    return true;
  }

  const permission = await Notifications.requestPermissionsAsync();

  return permission.status === 'granted';
}

// สร้าง Local Notification
export async function showAccidentNotification(
  accident: AccidentNotification
): Promise<boolean> {
  try {
    const hasPermission = await requestNotificationPermission();

    if (!hasPermission) {
      console.log('[Notification] Permission denied');
      return false;
    }

    console.log('[Notification] Permission granted');

    await Notifications.scheduleNotificationAsync({
      content: {
        title: '🚨 แจ้งเตือนอุบัติเหตุ',
        body: `${accident.category}: ${accident.description}`,
          sound: 'default',

        data: {
          type: 'accident',
          category: accident.category,
          description: accident.description,
          severity: accident.severity,
        },
      },
      trigger: null,
    });

    console.log('[Notification] Scheduled successfully');

    return true;
  } catch (error) {
    console.error('[Notification] Error:', error);
    throw error;
  }
}
