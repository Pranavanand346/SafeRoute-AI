import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import { BrandColors, Card3DShadow, Radii, Spacing } from '../../constants/theme';
import { api, clearToken } from '../../services/api';

export default function ProfileScreen() {
  const router = useRouter();
  const [user, setUser] = useState<{ full_name: string; email: string; role: string } | null>(null);
  const [vehicles, setVehicles] = useState<Array<{ id: number; category: string; label: string }>>([]);

  useEffect(() => {
    api.getMe().then(setUser).catch(() => setUser(null));
    api.getVehicles().then(setVehicles).catch(() => setVehicles([]));
  }, []);

  const handleLogout = async () => {
    await clearToken();
    router.replace('/onboarding');
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Profile & Vehicles</Text>
      <View style={[styles.card, Card3DShadow]}>
        <Text style={styles.name}>{user ? user.full_name : 'Guest Mode'}</Text>
        <Text style={styles.email}>{user ? `${user.email} (${user.role})` : 'Sign in to sync vehicles & reports'}</Text>
      </View>

      <Text style={styles.section}>SAVED VEHICLES</Text>
      {vehicles.length === 0 ? (
        <Text style={styles.empty}>No saved vehicles.</Text>
      ) : (
        vehicles.map((v) => (
          <View key={v.id} style={[styles.vCard, Card3DShadow]}>
            <Text style={styles.vLabel}>{v.label}</Text>
            <Text style={styles.vCat}>{v.category.replace('_', ' ')}</Text>
          </View>
        ))
      )}

      <TouchableOpacity style={[styles.logoutBtn, Card3DShadow]} onPress={handleLogout}>
        <Text style={styles.logoutText}>{user ? 'Sign Out' : 'Go to Sign In'}</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: BrandColors.midnightTeal, padding: Spacing.lg, paddingTop: 56 },
  title: { fontSize: 26, fontWeight: '900', color: BrandColors.textLight, marginBottom: Spacing.lg },
  card: {
    backgroundColor: BrandColors.surfaceCard,
    padding: Spacing.md,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: BrandColors.borderGlow,
    marginBottom: Spacing.lg,
  },
  name: { color: BrandColors.electricLime, fontSize: 18, fontWeight: '900' },
  email: { color: BrandColors.icyBlue, fontSize: 13, marginTop: 4 },
  section: { fontSize: 11, fontWeight: '800', letterSpacing: 1, color: BrandColors.brightCyan, marginBottom: Spacing.sm },
  empty: { color: BrandColors.textMuted, fontSize: 13 },
  vCard: {
    backgroundColor: BrandColors.surfaceCard,
    padding: Spacing.md,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: BrandColors.borderGlow,
    marginBottom: Spacing.sm,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  vLabel: { fontWeight: '700', color: BrandColors.textLight },
  vCat: { color: BrandColors.icyBlue, textTransform: 'capitalize' },
  logoutBtn: {
    backgroundColor: BrandColors.electricLime,
    padding: Spacing.md,
    borderRadius: Radii.pill,
    alignItems: 'center',
    marginTop: Spacing.xl,
  },
  logoutText: { color: BrandColors.midnightTeal, fontWeight: '900' },
});
