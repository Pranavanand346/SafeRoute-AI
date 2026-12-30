import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import { BrandColors, Fonts } from '../constants/theme';

const VEHICLES = [
  { id: 'two_wheeler', title: 'TWO-WHEELER', desc: 'Gravel, potholes & night-lighting alerts' },
  { id: 'car', title: 'CAR', desc: 'Sharp curves, visibility & waterlogging' },
  { id: 'heavy_vehicle', title: 'HEAVY VEHICLE', desc: 'Narrow bridges & road-class limits' },
];

export default function OnboardingScreen() {
  const router = useRouter();
  const [selected, setSelected] = useState('two_wheeler');

  return (
    <View style={styles.container}>
      <View style={styles.topRow}>
        <Text style={styles.brand}>SAFEROUTE</Text>
        <Text style={styles.tag}>SETUP</Text>
      </View>

      <View style={styles.heroBox}>
        <Text style={styles.hero}>SELECT YOUR{'\n'}VEHICLE.</Text>
      </View>

      {VEHICLES.map((v, idx) => {
        const active = selected === v.id;
        return (
          <TouchableOpacity
            key={v.id}
            style={[styles.row, active && styles.rowActive]}
            onPress={() => setSelected(v.id)}
          >
            <Text style={styles.num}>0{idx + 1}</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.vTitle}>{v.title}</Text>
              <Text style={styles.vDesc}>{v.desc}</Text>
            </View>
          </TouchableOpacity>
        );
      })}

      <TouchableOpacity
        style={styles.cta}
        onPress={() => router.replace({ pathname: '/login', params: { vehicle: selected } })}
      >
        <Text style={styles.ctaTxt}>CONTINUE →</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: BrandColors.background, paddingTop: 42 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 10, borderBottomWidth: 1.5, borderColor: BrandColors.ink },
  brand: { fontFamily: Fonts.display, fontSize: 18, color: BrandColors.ink },
  tag: { fontFamily: Fonts.mono, fontSize: 11, color: BrandColors.ink },
  heroBox: { padding: 16, borderBottomWidth: 1.5, borderColor: BrandColors.ink },
  hero: { fontFamily: Fonts.display, fontSize: 44, lineHeight: 46, color: BrandColors.ink },
  row: { flexDirection: 'row', alignItems: 'center', padding: 16, borderBottomWidth: 1.5, borderColor: BrandColors.ink, gap: 14 },
  rowActive: { backgroundColor: BrandColors.accent },
  num: { fontFamily: Fonts.display, fontSize: 28, color: BrandColors.primary },
  vTitle: { fontFamily: Fonts.display, fontSize: 20, color: BrandColors.ink },
  vDesc: { fontFamily: Fonts.body, fontSize: 13, color: BrandColors.ink, marginTop: 2 },
  cta: { minHeight: 56, backgroundColor: BrandColors.primary, justifyContent: 'center', alignItems: 'center', borderBottomWidth: 1.5, borderColor: BrandColors.ink },
  ctaTxt: { fontFamily: Fonts.display, fontSize: 22, color: BrandColors.ink },
});
