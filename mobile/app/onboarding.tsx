import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import { BrandColors, Card3DShadow, Radii, Spacing } from '../constants/theme';

const VEHICLES = [
  { id: 'two_wheeler', title: 'Two-Wheeler', desc: 'Motorcycles & scooters — gravel, potholes & night-lighting alerts' },
  { id: 'car', title: 'Car', desc: 'Four-wheelers — sharp curves, visibility & waterlogging alerts' },
  { id: 'heavy_vehicle', title: 'Heavy Vehicle', desc: 'Buses & trucks — narrow bridges & road-class compatibility' },
];

export default function OnboardingScreen() {
  const router = useRouter();
  const [selected, setSelected] = useState('two_wheeler');

  return (
    <View style={styles.container}>
      <Text style={styles.brand}>SAFEROUTE AI</Text>
      <Text style={styles.tagline}>Predict the Risk. Navigate Safer. Protect Every Journey.</Text>

      <Text style={styles.sectionTitle}>SELECT PRIMARY VEHICLE</Text>
      {VEHICLES.map((v) => {
        const active = selected === v.id;
        return (
          <TouchableOpacity
            key={v.id}
            style={[styles.card, Card3DShadow, active && styles.cardActive]}
            onPress={() => setSelected(v.id)}
          >
            <Text style={[styles.cardTitle, active && styles.cardTitleActive]}>{v.title}</Text>
            <Text style={[styles.cardDesc, active && styles.cardDescActive]}>{v.desc}</Text>
          </TouchableOpacity>
        );
      })}

      <TouchableOpacity
        style={[styles.cta, Card3DShadow]}
        onPress={() => router.replace({ pathname: '/login', params: { vehicle: selected } })}
      >
        <Text style={styles.ctaText}>Continue to Sign In</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: BrandColors.midnightTeal, padding: Spacing.lg, justifyContent: 'center' },
  brand: { color: BrandColors.electricLime, fontSize: 30, fontWeight: '900', letterSpacing: 1.5 },
  tagline: { color: BrandColors.icyBlue, fontSize: 14, marginTop: 6, marginBottom: Spacing.xl },
  sectionTitle: { color: BrandColors.brightCyan, fontSize: 12, fontWeight: '800', letterSpacing: 1.2, marginBottom: Spacing.md },
  card: {
    backgroundColor: BrandColors.surfaceCard,
    padding: Spacing.md,
    borderRadius: Radii.md,
    marginBottom: Spacing.sm,
    borderWidth: 1,
    borderColor: BrandColors.borderGlow,
  },
  cardActive: { backgroundColor: BrandColors.electricLime, borderColor: BrandColors.electricLime },
  cardTitle: { color: BrandColors.textLight, fontSize: 16, fontWeight: '800' },
  cardTitleActive: { color: BrandColors.midnightTeal },
  cardDesc: { color: BrandColors.textMuted, fontSize: 12, marginTop: 4 },
  cardDescActive: { color: BrandColors.deepTeal },
  cta: {
    backgroundColor: BrandColors.electricLime,
    padding: Spacing.md,
    borderRadius: Radii.pill,
    alignItems: 'center',
    marginTop: Spacing.lg,
  },
  ctaText: { color: BrandColors.midnightTeal, fontSize: 16, fontWeight: '900' },
});
