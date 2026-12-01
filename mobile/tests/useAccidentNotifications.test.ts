
import React, { useEffect } from 'react';
import * as Notifications from 'expo-notifications';
import { render, act } from '@testing-library/react-native';

import { useAccidentNotifications } from '../src/hooks/useAccidentNotifications';
import { addNotificationListeners } from '../src/services/notifications/notificationListener';

jest.mock('../src/services/notifications/notificationListener', () => ({
  addNotificationListeners: jest.fn(),
}));

type TestComponentProps = {
  onNotificationChange?: (
    notification: Notifications.Notification | null
  ) => void;
};

function TestComponent({ onNotificationChange }: TestComponentProps) {
  const { lastNotification } = useAccidentNotifications();

  useEffect(() => {
    onNotificationChange?.(lastNotification);
  }, [lastNotification, onNotificationChange]);

  return null;
}

describe('useAccidentNotifications', () => {
  const cleanup = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    (addNotificationListeners as jest.Mock).mockReturnValue(cleanup);
  });

  it('should register notification listeners when the hook is mounted', async () => {
    await render(React.createElement(TestComponent));

    expect(addNotificationListeners).toHaveBeenCalledTimes(1);
  });

  it('should cleanup listeners when the hook is unmounted', async () => {
    const screen = await render(React.createElement(TestComponent));

    await screen.unmount();

    expect(cleanup).toHaveBeenCalledTimes(1);
  });

  it('should expose the latest received notification', async () => {
    const onNotificationChange = jest.fn();

    await render(
      React.createElement(TestComponent, {
        onNotificationChange,
      })
    );

    const onReceived = (addNotificationListeners as jest.Mock)
      .mock.calls[0][0] as (
        notification: Notifications.Notification
      ) => void;

    const notification = {
      request: {
        identifier: 'accident-001',
        content: {
          title: 'แจ้งเตือนอุบัติเหตุ',
          body: 'เกิดอุบัติเหตุบนถนน',
        },
      },
    } as Notifications.Notification;

    await act(async () => {
      onReceived(notification);
    });

    expect(onNotificationChange).toHaveBeenLastCalledWith(notification);
  });
});
