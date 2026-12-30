import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import { BrandColors, Fonts } from '../../constants/theme';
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
      <View style={styles.topRow}>
        <Text style={styles.brand}>SAFEROUTE</Text>
        <Text style={styles.tag}>PROFILE</Text>
      </View>

      <View style={styles.row}>
        <Text style={styles.name}>{user ? user.full_name.toUpperCase() : 'GUEST MODE'}</Text>
        <Text style={styles.meta}>{user ? `${user.email} / ${user.role.toUpperCase()}` : 'SIGN IN TO SYNC'}</Text>
      </View>

      <View style={styles.row}>
        <Text style={styles.tag}>SAVED VEHICLES ({vehicles.length})</Text>
      </View>
      {vehicles.map((v) => (
        <View key={v.id} style={styles.vRow}>
          <Text style={styles.vLabel}>{v.label}</Text>
          <Text style={styles.tag}>{v.category.replace('_', ' ').toUpperCase()}</Text>
        </View>
      ))}

      <TouchableOpacity style={styles.cta} onPress={handleLogout}>
        <Text style={styles.ctaTxt}>{user ? 'SIGN OUT →' : 'SIGN IN →'}</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: BrandColors.background, paddingTop: 42 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 10, borderBottomWidth: 1.5, borderColor: BrandColors.ink },
  brand: { fontFamily: Fonts.display, fontSize: 18, color: BrandColors.ink },
  tag: { fontFamily: Fonts.mono, fontSize: 11, color: BrandColors.ink },
  row: { padding: 16, borderBottomWidth: 1.5, borderColor: BrandColors.ink },
  name: { fontFamily: Fonts.display, fontSize: 26, color: BrandColors.ink },
  meta: { fontFamily: Fonts.mono, fontSize: 11, color: BrandColors.ink, marginTop: 4 },
  vRow: { padding: 16, borderBottomWidth: 1.5, borderColor: BrandColors.ink, flexDirection: 'row', justifyContent: 'space-between' },
  vLabel: { fontFamily: Fonts.bodyBold, fontSize: 14, color: BrandColors.ink },
  cta: { minHeight: 54, backgroundColor: BrandColors.primary, justifyContent: 'center', alignItems: 'center', marginTop: 24, borderTopWidth: 1.5, borderBottomWidth: 1.5, borderColor: BrandColors.ink },
  ctaTxt: { fontFamily: Fonts.display, fontSize: 20, color: BrandColors.ink },
});
