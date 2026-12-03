import React, { useState, useEffect } from 'react';

import {
  View,
  Text,
  Pressable,
  StyleSheet,
} from 'react-native';

type Accident = {
  category: string;
  description: string;
  severity: 'low' | 'medium' | 'high';
};

type NotificationBannerProps = {
  accident: Accident | null;
};

export default function NotificationBanner({
  accident,
}: NotificationBannerProps) {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    setVisible(true);
  }, [
    accident?.category,
    accident?.description,
    accident?.severity,
  ]);

  if (!accident || !visible) {
    return null;
  }

  const severityColor = {
    low: '#16A34A',
    medium: '#D97706',
    high: '#DC2626',
  }[accident.severity];

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>
          🚨 แจ้งเตือนอุบัติเหตุ
        </Text>

        <Pressable
          testID="close-notification"
          onPress={() => setVisible(false)}
          accessibilityRole="button"
          accessibilityLabel="ปิดการแจ้งเตือน"
        >
          <Text style={styles.closeButton}>✕</Text>
        </Pressable>
      </View>

      <View style={styles.content}>
        <View
          style={[
            styles.severityIndicator,
            { backgroundColor: severityColor },
          ]}
        />

        <View style={styles.textContainer}>
          <Text style={styles.category}>
            {accident.category}
          </Text>

          <Text style={styles.description}>
            {accident.description}
          </Text>

          <Text style={[styles.severity, { color: severityColor }]}>
            ระดับความรุนแรง: {accident.severity.toUpperCase()}
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    margin: 12,
    padding: 14,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderLeftWidth: 5,
    borderLeftColor: '#DC2626',
    elevation: 4,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#DC2626',
  },
  closeButton: {
    fontSize: 18,
    color: '#666666',
    paddingHorizontal: 6,
  },
  content: {
    flexDirection: 'row',
    marginTop: 12,
  },
  severityIndicator: {
    width: 4,
    borderRadius: 4,
    marginRight: 10,
  },
  textContainer: {
    flex: 1,
  },
  category: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#222222',
  },
  description: {
    fontSize: 14,
    color: '#555555',
    marginTop: 4,
  },
  severity: {
    fontSize: 12,
    fontWeight: 'bold',
    marginTop: 8,
  },
});
