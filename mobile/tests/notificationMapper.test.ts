import { mapNotificationToAccident } from '../src/services/notifications/notificationMapper';

describe('mapNotificationToAccident', () => {
  it('should map valid accident notification data', () => {
    const result = mapNotificationToAccident({
      type: 'accident',
      category: 'อุบัติเหตุทางรถยนต์',
      description: 'รถชนบริเวณสี่แยก',
      severity: 'high',
    });

    expect(result).toEqual({
      category: 'อุบัติเหตุทางรถยนต์',
      description: 'รถชนบริเวณสี่แยก',
      severity: 'high',
    });
  });

  it('should return null for non-accident notification', () => {
    expect(
      mapNotificationToAccident({ type: 'message' })
    ).toBeNull();
  });

  it('should return null for invalid severity', () => {
    expect(
      mapNotificationToAccident({
        type: 'accident',
        category: 'อุบัติเหตุ',
        description: 'รถชน',
        severity: 'critical',
      })
    ).toBeNull();
  });

  it('should return null for missing data', () => {
    expect(mapNotificationToAccident(null)).toBeNull();
  });
});