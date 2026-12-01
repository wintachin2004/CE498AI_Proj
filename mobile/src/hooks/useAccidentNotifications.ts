
import { useEffect, useState } from 'react';
import * as Notifications from 'expo-notifications';

import { addNotificationListeners } from '../services/notifications/notificationListener';

export function useAccidentNotifications() {
  const [lastNotification, setLastNotification] =
    useState<Notifications.Notification | null>(null);

  useEffect(() => {
    const cleanup = addNotificationListeners(
      (notification) => {
        setLastNotification(notification);
      },
      (response) => {
        setLastNotification(response.notification);
      }
    );

    return cleanup;
  }, []);

  return {
    lastNotification,
  };
}
