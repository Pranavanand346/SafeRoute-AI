import React from 'react';
import { StyleSheet, Text, TextInput, TextInputProps, View } from 'react-native';
import { BrandColors, Radii, Spacing } from '../../constants/theme';

interface InputProps extends TextInputProps {
  label?: string;
}

export function Input({ label, style, ...props }: InputProps) {
  return (
    <View style={styles.wrap}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <TextInput
        placeholderTextColor={BrandColors.secondary}
        style={[styles.input, style]}
        {...props}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: Spacing.sm },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: BrandColors.secondary,
    marginBottom: 6,
    letterSpacing: 0.3,
  },
  input: {
    minHeight: 48,
    backgroundColor: BrandColors.surfaceElevated,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: BrandColors.border,
    paddingHorizontal: Spacing.md,
    paddingVertical: 12,
    fontSize: 14,
    color: BrandColors.ink,
  },
});
