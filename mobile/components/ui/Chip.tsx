import React from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import * as Haptics from 'expo-haptics';
import { BrandColors, Radii, Spacing } from '../../constants/theme';

interface ChipProps {
  label: string;
  selected?: boolean;
  onPress: () => void;
}

export function Chip({ label, selected = false, onPress }: ChipProps) {
  return (
    <Pressable
      onPress={() => {
        Haptics.selectionAsync().catch(() => {});
        onPress();
      }}
      style={[styles.chip, selected && styles.selected]}
    >
      <Text style={[styles.text, selected && styles.selectedText]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    minHeight: 40,
    paddingHorizontal: Spacing.md,
    borderRadius: Radii.pill,
    backgroundColor: BrandColors.surface,
    borderWidth: 1,
    borderColor: BrandColors.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  selected: {
    backgroundColor: BrandColors.primary,
    borderColor: BrandColors.primary,
  },
  text: {
    fontSize: 13,
    fontWeight: '600',
    color: BrandColors.ink,
    textTransform: 'capitalize',
  },
  selectedText: {
    color: BrandColors.white,
  },
});
