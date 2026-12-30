import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  ViewStyle,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { BrandColors, Elevation, Radii, Spacing } from '../../constants/theme';

interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'accent' | 'secondary' | 'danger';
  loading?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
}

export function Button({
  label,
  onPress,
  variant = 'primary',
  loading = false,
  disabled = false,
  style,
}: ButtonProps) {
  const handlePress = () => {
    if (disabled || loading) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    onPress();
  };

  const bg =
    variant === 'primary'
      ? BrandColors.primary
      : variant === 'accent'
      ? BrandColors.accent
      : variant === 'danger'
      ? BrandColors.danger
      : BrandColors.surface;

  const textColor =
    variant === 'primary' || variant === 'danger'
      ? BrandColors.white
      : BrandColors.ink;

  return (
    <Pressable
      onPress={handlePress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.base,
        Elevation.card,
        { backgroundColor: bg, opacity: disabled ? 0.55 : 1 },
        variant === 'secondary' && styles.secondaryBorder,
        pressed && styles.pressed,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={textColor} />
      ) : (
        <Text style={[styles.label, { color: textColor }]}>{label}</Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 48,
    borderRadius: Radii.md,
    paddingHorizontal: Spacing.lg,
    justifyContent: 'center',
    alignItems: 'center',
    borderBottomWidth: 3,
    borderBottomColor: 'rgba(23, 35, 43, 0.22)',
  },
  secondaryBorder: {
    borderWidth: 1,
    borderColor: BrandColors.border,
  },
  pressed: {
    transform: [{ translateY: 2 }],
    borderBottomWidth: 1,
  },
  label: {
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
});
