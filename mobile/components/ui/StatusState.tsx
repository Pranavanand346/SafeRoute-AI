import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { BrandColors, Radii, Spacing } from '../../constants/theme';
import { Button } from './Button';

export function LoadingState({ message = 'Loading...' }: { message?: string }) {
  return (
    <View style={styles.box}>
      <ActivityIndicator color={BrandColors.primary} />
      <Text style={styles.text}>{message}</Text>
    </View>
  );
}

export function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <View style={[styles.box, styles.errorBox]}>
      <Text style={styles.errorText}>{message}</Text>
      {onRetry ? (
        <Button label="Retry" variant="secondary" onPress={onRetry} style={styles.retryBtn} />
      ) : null}
    </View>
  );
}

export function OfflineBanner({ message }: { message: string }) {
  return (
    <View style={styles.offline}>
      <Text style={styles.offlineText}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    padding: Spacing.md,
    borderRadius: Radii.md,
    backgroundColor: BrandColors.surface,
    borderWidth: 1,
    borderColor: BrandColors.border,
    alignItems: 'center',
    gap: 8,
  },
  text: { fontSize: 13, color: BrandColors.secondary, fontWeight: '600' },
  errorBox: { borderColor: BrandColors.danger, backgroundColor: '#FDF2F2' },
  errorText: { fontSize: 13, color: BrandColors.danger, fontWeight: '700', textAlign: 'center' },
  retryBtn: { minHeight: 40, paddingHorizontal: Spacing.md },
  offline: {
    backgroundColor: BrandColors.accent,
    paddingHorizontal: Spacing.md,
    paddingVertical: 8,
    borderRadius: Radii.sm,
  },
  offlineText: { color: BrandColors.ink, fontSize: 12, fontWeight: '700' },
});
