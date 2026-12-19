import React from 'react';
import { ScrollView, StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';
import { BrandColors, Card3DShadow, Radii, Spacing } from '../../constants/theme';
import { useNavigationState } from '../../context/NavigationContext';

export default function HazardSettingsScreen() {
  const {
    voiceEnabled,
    setVoiceEnabled,
    helmetChimeEnabled,
    setHelmetChimeEnabled,
    hazardLeadMeters,
    setHazardLeadMeters,
  } = useNavigationState();

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Hazard & Alert Settings</Text>

      <View style={[styles.card, Card3DShadow]}>
        <Text style={styles.label}>VOICE GUIDANCE</Text>
        <Switch value={voiceEnabled} onValueChange={setVoiceEnabled} />
      </View>

      <View style={[styles.card, Card3DShadow]}>
        <Text style={styles.label}>HELMET VOICE CHIMES</Text>
        <Switch value={helmetChimeEnabled} onValueChange={setHelmetChimeEnabled} />
      </View>

      <Text style={styles.section}>HAZARD LEAD DISTANCE</Text>
      <View style={styles.row}>
        {[150, 300, 500].map((m) => (
          <TouchableOpacity
            key={m}
            style={[styles.pill, hazardLeadMeters === m && styles.pillActive]}
            onPress={() => setHazardLeadMeters(m)}
          >
            <Text style={[styles.pillText, hazardLeadMeters === m && styles.pillTextActive]}>
              {m} m
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: BrandColors.midnightTeal },
  content: { padding: Spacing.lg, paddingTop: 56 },
  title: { fontSize: 24, fontWeight: '900', color: BrandColors.textLight, marginBottom: Spacing.lg },
  card: {
    backgroundColor: BrandColors.surfaceCard,
    padding: Spacing.md,
    borderRadius: Radii.md,
    marginBottom: Spacing.sm,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    minHeight: 56,
  },
  label: { color: BrandColors.textLight, fontWeight: '800', fontSize: 13 },
  section: { color: BrandColors.textMuted, fontSize: 11, fontWeight: '800', marginTop: Spacing.lg, marginBottom: Spacing.sm },
  row: { flexDirection: 'row', gap: 8 },
  pill: {
    flex: 1,
    minHeight: 48,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: Radii.sm,
    backgroundColor: BrandColors.surfaceCard,
    borderWidth: 1,
    borderColor: BrandColors.borderGlow,
  },
  pillActive: { backgroundColor: BrandColors.electricLime, borderColor: BrandColors.electricLime },
  pillText: { color: BrandColors.icyBlue, fontWeight: '800', fontVariant: ['tabular-nums'] },
  pillTextActive: { color: BrandColors.midnightTeal },
});
