import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import { BrandColors, Card3DShadow, Radii, Spacing } from '../../constants/theme';
import { useNavigationState } from '../../context/NavigationContext';

const STOPS = [
  { id: '1', name: 'IndianOil Highway Fuel', type: 'FUEL', distKm: 4.2, lat: 12.712, lon: 79.992 },
  { id: '2', name: 'Zeon EV Fast Charger (60kW)', type: 'EV', distKm: 8.5, lat: 12.765, lon: 80.021 },
  { id: '3', name: 'BPCL NH-32 Service Plaza', type: 'FUEL', distKm: 14.1, lat: 12.832, lon: 80.064 },
];

export default function StopsScreen() {
  const router = useRouter();
  const { setDestination } = useNavigationState();
  const [filter, setFilter] = useState<'ALL' | 'FUEL' | 'EV'>('ALL');

  const filtered = STOPS.filter((s) => filter === 'ALL' || s.type === filter);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Fuel & EV Stops</Text>
      <View style={styles.row}>
        {(['ALL', 'FUEL', 'EV'] as const).map((f) => (
          <TouchableOpacity
            key={f}
            style={[styles.pill, filter === f && styles.pillActive]}
            onPress={() => setFilter(f)}
          >
            <Text style={[styles.pillText, filter === f && styles.pillTextActive]}>{f}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {filtered.map((s) => (
        <View key={s.id} style={[styles.card, Card3DShadow]}>
          <View>
            <Text style={styles.name}>{s.name}</Text>
            <Text style={styles.meta}>
              {s.type} • {s.distKm} km ahead
            </Text>
          </View>
          <TouchableOpacity
            style={styles.addBtn}
            onPress={() => {
              setDestination({ label: s.name, lat: s.lat, lon: s.lon });
              router.push('/(tabs)/plan');
            }}
          >
            <Text style={styles.addText}>ROUTE</Text>
          </TouchableOpacity>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: BrandColors.midnightTeal },
  content: { padding: Spacing.lg, paddingTop: 56 },
  title: { fontSize: 24, fontWeight: '900', color: BrandColors.textLight, marginBottom: Spacing.md },
  row: { flexDirection: 'row', gap: 8, marginBottom: Spacing.lg },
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
  pillText: { color: BrandColors.icyBlue, fontWeight: '800', fontSize: 12 },
  pillTextActive: { color: BrandColors.midnightTeal },
  card: {
    backgroundColor: BrandColors.surfaceCard,
    padding: Spacing.md,
    borderRadius: Radii.md,
    marginBottom: Spacing.sm,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  name: { color: BrandColors.textLight, fontWeight: '800', fontSize: 15 },
  meta: { color: BrandColors.textMuted, fontSize: 12, marginTop: 4, fontVariant: ['tabular-nums'] },
  addBtn: { backgroundColor: BrandColors.electricLime, paddingHorizontal: 16, paddingVertical: 10, borderRadius: Radii.sm },
  addText: { color: BrandColors.midnightTeal, fontWeight: '900', fontSize: 12 },
});
