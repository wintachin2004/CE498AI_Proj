
import * as Notifications from 'expo-notifications';
import { addNotificationListeners } from '../src/services/notifications/notificationListener';

jest.mock('expo-notifications', () => ({
  addNotificationReceivedListener: jest.fn(),
  addNotificationResponseReceivedListener: jest.fn(),
}));

describe('addNotificationListeners', () => {
  const receivedRemove = jest.fn();
  const responseRemove = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();

    (Notifications.addNotificationReceivedListener as jest.Mock).mockReturnValue({
      remove: receivedRemove,
    });

    (Notifications.addNotificationResponseReceivedListener as jest.Mock).mockReturnValue({
      remove: responseRemove,
    });
  });

  it('should register notification received and response listeners', () => {
    const onReceived = jest.fn();
    const onResponse = jest.fn();

    addNotificationListeners(onReceived, onResponse);

    expect(Notifications.addNotificationReceivedListener).toHaveBeenCalledWith(
      expect.any(Function)
    );

    expect(Notifications.addNotificationResponseReceivedListener).toHaveBeenCalledWith(
      expect.any(Function)
    );
  });

  it('should call onReceived when a notification is received', () => {
    const onReceived = jest.fn();

    addNotificationListeners(onReceived);

    const receivedCallback = (Notifications.addNotificationReceivedListener as jest.Mock)
      .mock.calls[0][0];

    const notification = { request: { identifier: 'test-notification' } };

    receivedCallback(notification);

    expect(onReceived).toHaveBeenCalledWith(notification);
  });

  it('should call onResponse when the user interacts with a notification', () => {
    const onResponse = jest.fn();

    addNotificationListeners(undefined, onResponse);

    const responseCallback = (
      Notifications.addNotificationResponseReceivedListener as jest.Mock
    ).mock.calls[0][0];

    const response = { actionIdentifier: 'default' };

    responseCallback(response);

    expect(onResponse).toHaveBeenCalledWith(response);
  });

  it('should remove both listeners when cleanup is called', () => {
    const cleanup = addNotificationListeners();

    cleanup();

    expect(receivedRemove).toHaveBeenCalledTimes(1);
    expect(responseRemove).toHaveBeenCalledTimes(1);
  });
});
