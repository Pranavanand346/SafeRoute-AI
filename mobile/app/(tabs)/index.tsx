import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import * as Location from 'expo-location';
import { useRouter } from 'expo-router';
import { BrandColors, Fonts, Typography } from '../../constants/theme';
import { api } from '../../services/api';
import { MapLibreView } from '../../components/MapLibreView';

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export default function HomeScreen() {
  const router = useRouter();
  const [coords, setCoords] = useState({ lat: 12.6819, lon: 79.9888 });
  const [hazards, setHazards] = useState<any[]>([]);

  useEffect(() => {
    api.getReports().then(setHazards).catch(() => setHazards([]));
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') return;
      try {
        const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
        setCoords({ lat: loc.coords.latitude, lon: loc.coords.longitude });
      } catch {}
    })();
  }, []);

  const nearby = hazards
    .map((h) => ({
      ...h,
      distKm: haversineKm(coords.lat, coords.lon, h.latitude, h.longitude),
    }))
    .sort((a, b) => a.distKm - b.distKm)
    .slice(0, 2);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.topRow}>
        <Text style={styles.brand}>SAFEROUTE</Text>
        <Text style={styles.coords}>
          {coords.lat.toFixed(4)} N / {coords.lon.toFixed(4)} E
        </Text>
      </View>

      <View style={styles.heroBox}>
        <Text style={styles.hero}>KNOW YOUR{'\n'}ROAD.</Text>
      </View>

      <TouchableOpacity
        style={styles.searchStrip}
        onPress={() => router.push('/(tabs)/plan')}
        activeOpacity={0.85}
      >
        <Text style={styles.searchTxt}>Where are you going?</Text>
        <Text style={styles.arrow}>→</Text>
      </TouchableOpacity>

      <View style={styles.mapBox}>
        <MapLibreView centerLat={coords.lat} centerLon={coords.lon} hazards={hazards} />
      </View>

      {nearby.length === 0 ? (
        <View style={styles.rowItem}>
          <Text style={styles.emptyTxt}>NO REPORTED HAZARDS NEARBY</Text>
        </View>
      ) : (
        nearby.map((h, idx) => (
          <View key={h.id} style={styles.rowItem}>
            <Text style={styles.num}>0{idx + 1}</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.hTitle}>{h.category.replace('_', ' ')}</Text>
              <Text style={styles.hMeta}>
                {(h.road_name || h.landmark || 'LOCAL ROAD').toUpperCase()} / {(h.severity || 'MEDIUM').toUpperCase()}
              </Text>
            </View>
            <Text style={styles.hDist}>{h.distKm.toFixed(1)} KM</Text>
          </View>
        ))
      )}

      <TouchableOpacity
        style={styles.cta}
        onPress={() => router.push('/(tabs)/report')}
        activeOpacity={0.85}
      >
        <Text style={styles.ctaTxt}>REPORT A HAZARD →</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: BrandColors.background },
  content: { paddingTop: 42 },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1.5,
    borderBottomColor: BrandColors.ink,
  },
  brand: { fontFamily: Fonts.display, fontSize: 18, color: BrandColors.ink },
  coords: { fontFamily: Fonts.mono, fontSize: 11, color: BrandColors.ink },
  heroBox: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1.5,
    borderBottomColor: BrandColors.ink,
  },
  hero: { fontFamily: Fonts.display, fontSize: 48, lineHeight: 50, color: BrandColors.ink },
  searchStrip: {
    minHeight: 52,
    backgroundColor: BrandColors.accent,
    paddingHorizontal: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1.5,
    borderBottomColor: BrandColors.ink,
  },
  searchTxt: { fontFamily: Fonts.bodyBold, fontSize: 15, color: BrandColors.ink },
  arrow: { fontSize: 18, color: BrandColors.ink, fontWeight: '700' },
  mapBox: { height: 240, borderBottomWidth: 1.5, borderBottomColor: BrandColors.ink },
  rowItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1.5,
    borderBottomColor: BrandColors.ink,
    gap: 14,
  },
  num: { fontFamily: Fonts.display, fontSize: 28, color: BrandColors.primary, ...Typography.tabular },
  hTitle: { fontFamily: Fonts.bodyBold, fontSize: 15, color: BrandColors.ink, textTransform: 'capitalize' },
  hMeta: { fontFamily: Fonts.mono, fontSize: 11, color: BrandColors.ink, marginTop: 2 },
  hDist: { fontFamily: Fonts.display, fontSize: 22, color: BrandColors.ink, ...Typography.tabular },
  emptyTxt: { fontFamily: Fonts.mono, fontSize: 12, color: BrandColors.ink },
  cta: {
    minHeight: 56,
    backgroundColor: BrandColors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    borderBottomWidth: 1.5,
    borderBottomColor: BrandColors.ink,
  },
  ctaTxt: { fontFamily: Fonts.display, fontSize: 22, color: BrandColors.ink, letterSpacing: 0.5 },
});
