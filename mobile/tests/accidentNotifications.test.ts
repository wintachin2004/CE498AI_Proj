
import * as Notifications from 'expo-notifications';
import { showAccidentNotification } from '../src/services/notifications/accidentNotifications';

jest.mock('expo-notifications', () => ({
  getPermissionsAsync: jest.fn(),
  requestPermissionsAsync: jest.fn(),
  scheduleNotificationAsync: jest.fn(),
  setNotificationChannelAsync: jest.fn(),
  AndroidImportance: {
    MAX: 5,
  },
}));

describe('Accident Notification', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  // Test 1: ส่งการแจ้งเตือนสำเร็จ
  test('ควรส่ง Notification เมื่อได้รับอนุญาต', async () => {
    (Notifications.getPermissionsAsync as jest.Mock)
      .mockResolvedValue({ status: 'granted' });

    (Notifications.scheduleNotificationAsync as jest.Mock)
      .mockResolvedValue('notification-id');

    const result = await showAccidentNotification({
      category: 'รถชนรถ',
      description: 'เกิดอุบัติเหตุบริเวณสี่แยก',
      severity: 'high',
    });

    expect(result).toBe(true);

    expect(Notifications.scheduleNotificationAsync)
      .toHaveBeenCalledWith(
        expect.objectContaining({
          content: expect.objectContaining({
            title: '🚨 แจ้งเตือนอุบัติเหตุ',
            body: 'รถชนรถ: เกิดอุบัติเหตุบริเวณสี่แยก',
            sound: 'default',
            data: {
              type: 'accident',
              category: 'รถชนรถ',
              description: 'เกิดอุบัติเหตุบริเวณสี่แยก',
              severity: 'high',
            },
          }),
          trigger: null,
        })
      );
  });

  // Test 2: ขอ Permission เมื่อยังไม่ได้รับอนุญาต
  test('ควรขอ Permission ก่อนส่ง Notification', async () => {
    (Notifications.getPermissionsAsync as jest.Mock)
      .mockResolvedValue({ status: 'undetermined' });

    (Notifications.requestPermissionsAsync as jest.Mock)
      .mockResolvedValue({ status: 'granted' });

    const result = await showAccidentNotification({
      category: 'รถชนคน',
      description: 'มีผู้ได้รับบาดเจ็บ',
      severity: 'high',
    });

    expect(Notifications.requestPermissionsAsync)
      .toHaveBeenCalled();

    expect(result).toBe(true);
  });

  // Test 3: ไม่ส่ง Notification เมื่อไม่ได้รับอนุญาต
  test('ไม่ควรส่ง Notification เมื่อ Permission ถูกปฏิเสธ', async () => {
    (Notifications.getPermissionsAsync as jest.Mock)
      .mockResolvedValue({ status: 'denied' });

    (Notifications.requestPermissionsAsync as jest.Mock)
      .mockResolvedValue({ status: 'denied' });

    const result = await showAccidentNotification({
      category: 'น้ำท่วม',
      description: 'ถนนมีน้ำท่วม',
      severity: 'medium',
    });

    expect(result).toBe(false);

    expect(Notifications.scheduleNotificationAsync)
      .not.toHaveBeenCalled();
  });
});
