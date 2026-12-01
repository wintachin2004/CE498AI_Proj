import type { AccidentNotification } from './accidentNotifications';

type NotificationData = {
  type?: unknown;
  category?: unknown;
  description?: unknown;
  severity?: unknown;
};

export function mapNotificationToAccident(
  data: unknown
): AccidentNotification | null {
  if (!data || typeof data !== 'object') {
    return null;
  }

  const notification = data as NotificationData;

  if (
    notification.type !== 'accident' ||
    typeof notification.category !== 'string' ||
    typeof notification.description !== 'string' ||
    !['low', 'medium', 'high'].includes(
      notification.severity as string
    )
  ) {
    return null;
  }

  return {
    category: notification.category,
    description: notification.description,
    severity: notification.severity as AccidentNotification['severity'],
  };
}