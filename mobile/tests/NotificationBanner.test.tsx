
import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react-native';

import NotificationBanner from '../src/components/notifications/NotificationBanner';

describe('NotificationBanner', () => {
  const accident = {
    category: 'อุบัติเหตุทางรถยนต์',
    description: 'รถชนบริเวณสี่แยก',
    severity: 'high' as const,
  };

  it('should display accident information', async () => {
    await render(<NotificationBanner accident={accident} />);

    expect(screen.getByText('🚨 แจ้งเตือนอุบัติเหตุ')).toBeTruthy();
    expect(screen.getByText('อุบัติเหตุทางรถยนต์')).toBeTruthy();
    expect(screen.getByText('รถชนบริเวณสี่แยก')).toBeTruthy();
  });

  it('should not display banner when accident is null', async () => {
    const { toJSON } = await render(
      <NotificationBanner accident={null} />
    );

    expect(toJSON()).toBeNull();
  });

  it('should close banner when close button is pressed', async () => {
    const { queryByText, getByTestId } = await render(
      <NotificationBanner accident={accident} />
    );

    expect(queryByText('🚨 แจ้งเตือนอุบัติเหตุ')).toBeTruthy();

    await fireEvent.press(getByTestId('close-notification'));
    
    expect(queryByText('🚨 แจ้งเตือนอุบัติเหตุ')).toBeNull();
  });
});
