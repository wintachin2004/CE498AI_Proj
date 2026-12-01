
import * as Notifications from 'expo-notifications';

type NotificationReceivedCallback = (
  notification: Notifications.Notification
) => void;

type NotificationResponseCallback = (
  response: Notifications.NotificationResponse
) => void;

export function addNotificationListeners(
  onReceived?: NotificationReceivedCallback,
  onResponse?: NotificationResponseCallback
): () => void {
  const receivedSubscription =
    Notifications.addNotificationReceivedListener((notification) => {
      onReceived?.(notification);
    });

  const responseSubscription =
    Notifications.addNotificationResponseReceivedListener((response) => {
      onResponse?.(response);
    });

  return () => {
    receivedSubscription.remove();
    responseSubscription.remove();
  };
}
