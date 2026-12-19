import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { RiskColors, Radii, Spacing } from '../constants/theme';

type RiskLevel = 'LOW' | 'MEDIUM' | 'HIGH' | 'UNKNOWN';

export function RiskBadge({ level }: { level: RiskLevel }) {
  const color = RiskColors[level] || RiskColors.UNKNOWN;
  const label =
    level === 'UNKNOWN' ? 'UNKNOWN / INSUFFICIENT DATA' : `${level} RISK`;

  return (
    <View style={[styles.badge, { backgroundColor: `${color}22`, borderColor: `${color}88` }]}>
      <View style={[styles.dot, { backgroundColor: color }]} />
      <Text style={[styles.text, { color }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: Radii.pill,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    marginRight: 6,
  },
  text: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
});
