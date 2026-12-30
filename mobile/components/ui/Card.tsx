import React from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';
import { BrandColors, Elevation, Radii, Spacing } from '../../constants/theme';

interface CardProps {
  children: React.ReactNode;
  elevated?: boolean;
  style?: ViewStyle;
}

export function Card({ children, elevated = false, style }: CardProps) {
  return (
    <View
      style={[
        styles.card,
        elevated ? Elevation.floating : Elevation.card,
        style,
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: BrandColors.surface,
    borderRadius: Radii.md,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: BrandColors.border,
    borderTopWidth: 1.5,
    borderTopColor: BrandColors.topHighlight,
  },
});
