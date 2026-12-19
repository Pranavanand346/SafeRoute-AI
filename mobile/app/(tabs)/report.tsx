import React, { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import * as Location from 'expo-location';
import { BrandColors, Card3DShadow, Radii, Spacing } from '../../constants/theme';
import { api, getOfflineCache, setOfflineCache } from '../../services/api';

const CATEGORIES = [
  'pothole',
  'gravel_sand',
  'waterlogging',
  'poor_lighting',
  'damaged_surface',
  'road_obstruction',
];

export default function ReportHazardScreen() {
  const [category, setCategory] = useState('pothole');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    setSubmitting(true);
    let lat = 12.6819;
    let lon = 79.9888;
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status === 'granted') {
        const loc = await Location.getCurrentPositionAsync({});
        lat = loc.coords.latitude;
        lon = loc.coords.longitude;
      }
    } catch {}

    const payload = { category, description: description.trim() || undefined, latitude: lat, longitude: lon };
    try {
      await api.submitReport(payload);
      Alert.alert('Report Submitted', 'Status: Pending authority verification.');
      setDescription('');
    } catch {
      const existing = (await getOfflineCache<any[]>('queued_reports'))?.data || [];
      await setOfflineCache('queued_reports', [...existing, payload]);
      Alert.alert('Saved Offline', 'Queued locally for submission when connectivity returns.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Report Road Hazard</Text>
      <View style={[styles.warningBox, Card3DShadow]}>
        <Text style={styles.warningText}>
          Safety Notice: Only submit hazard reports when your vehicle is safely stopped.
        </Text>
      </View>

      <Text style={styles.label}>HAZARD CATEGORY</Text>
      <View style={styles.grid}>
        {CATEGORIES.map((c) => (
          <TouchableOpacity
            key={c}
            style={[styles.chip, category === c && styles.chipActive]}
            onPress={() => setCategory(c)}
          >
            <Text style={[styles.chipText, category === c && styles.chipTextActive]}>
              {c.replace('_', ' ')}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={styles.label}>DESCRIPTION (OPTIONAL)</Text>
      <TextInput
        style={styles.textarea}
        multiline
        numberOfLines={3}
        placeholder="Describe the hazard..."
        placeholderTextColor={BrandColors.textMuted}
        value={description}
        onChangeText={setDescription}
      />

      <TouchableOpacity style={[styles.cta, Card3DShadow]} onPress={handleSubmit} disabled={submitting}>
        <Text style={styles.ctaText}>{submitting ? 'Submitting...' : 'Submit Hazard Report'}</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: BrandColors.midnightTeal },
  content: { padding: Spacing.lg, paddingTop: 56 },
  title: { fontSize: 26, fontWeight: '900', color: BrandColors.textLight, marginBottom: Spacing.md },
  warningBox: {
    backgroundColor: BrandColors.surfaceCard,
    padding: Spacing.md,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: BrandColors.borderGlow,
    marginBottom: Spacing.lg,
  },
  warningText: { color: BrandColors.brightCyan, fontSize: 13, fontWeight: '600' },
  label: { fontSize: 11, fontWeight: '800', letterSpacing: 1, color: BrandColors.icyBlue, marginBottom: Spacing.sm },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: Spacing.lg },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: Radii.pill,
    backgroundColor: BrandColors.surfaceCard,
    borderWidth: 1,
    borderColor: BrandColors.borderGlow,
  },
  chipActive: { backgroundColor: BrandColors.electricLime, borderColor: BrandColors.electricLime },
  chipText: { fontSize: 12, fontWeight: '700', color: BrandColors.icyBlue, textTransform: 'capitalize' },
  chipTextActive: { color: BrandColors.midnightTeal },
  textarea: {
    backgroundColor: BrandColors.surfaceCard,
    color: BrandColors.textLight,
    borderRadius: Radii.md,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: BrandColors.borderGlow,
    minHeight: 96,
    textAlignVertical: 'top',
    marginBottom: Spacing.lg,
  },
  cta: {
    backgroundColor: BrandColors.electricLime,
    padding: Spacing.md,
    borderRadius: Radii.pill,
    alignItems: 'center',
  },
  ctaText: { color: BrandColors.midnightTeal, fontSize: 16, fontWeight: '900' },
});
