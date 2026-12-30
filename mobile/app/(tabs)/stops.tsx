import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import { BrandColors, Fonts, Typography } from '../../constants/theme';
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
      <View style={styles.topRow}>
        <Text style={styles.brand}>SAFEROUTE</Text>
        <Text style={styles.tag}>FUEL & EV STOPS</Text>
      </View>

      <View style={styles.row3}>
        {(['ALL', 'FUEL', 'EV'] as const).map((f) => (
          <TouchableOpacity key={f} style={[styles.tabBtn, filter === f && styles.tabActive]} onPress={() => setFilter(f)}>
            <Text style={[styles.tabTxt, filter === f && styles.tabTxtActive]}>{f}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {filtered.map((s) => (
        <View key={s.id} style={styles.item}>
          <View>
            <Text style={styles.name}>{s.name}</Text>
            <Text style={styles.meta}>{s.type} / {s.distKm} KM AHEAD</Text>
          </View>
          <TouchableOpacity style={styles.routeBtn} onPress={() => { setDestination({ label: s.name, lat: s.lat, lon: s.lon }); router.push('/(tabs)/plan'); }}>
            <Text style={styles.routeTxt}>ROUTE</Text>
          </TouchableOpacity>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: BrandColors.background },
  content: { paddingTop: 42 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 10, borderBottomWidth: 1.5, borderColor: BrandColors.ink },
  brand: { fontFamily: Fonts.display, fontSize: 18, color: BrandColors.ink },
  tag: { fontFamily: Fonts.mono, fontSize: 11, color: BrandColors.ink },
  row3: { flexDirection: 'row', borderBottomWidth: 1.5, borderColor: BrandColors.ink },
  tabBtn: { flex: 1, minHeight: 48, justifyContent: 'center', alignItems: 'center', borderRightWidth: 1.5, borderColor: BrandColors.ink },
  tabActive: { backgroundColor: BrandColors.ink },
  tabTxt: { fontFamily: Fonts.mono, fontSize: 11, color: BrandColors.ink },
  tabTxtActive: { color: BrandColors.background },
  item: { padding: 16, borderBottomWidth: 1.5, borderColor: BrandColors.ink, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  name: { fontFamily: Fonts.bodyBold, fontSize: 15, color: BrandColors.ink },
  meta: { fontFamily: Fonts.mono, fontSize: 11, color: BrandColors.ink, marginTop: 2, ...Typography.tabular },
  routeBtn: { minHeight: 40, paddingHorizontal: 14, backgroundColor: BrandColors.primary, justifyContent: 'center', borderWidth: 1.5, borderColor: BrandColors.ink },
  routeTxt: { fontFamily: Fonts.mono, fontSize: 11, color: BrandColors.ink },
});
