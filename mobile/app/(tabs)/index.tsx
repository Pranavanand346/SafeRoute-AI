import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import * as Location from 'expo-location';
import { useRouter } from 'expo-router';
import { BrandColors, Elevation, Radii, RiskColors, Spacing, Typography } from '../../constants/theme';
import { api } from '../../services/api';
import { MapLibreView } from '../../components/MapLibreView';
import { Button } from '../../components/ui/Button';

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
    <View style={styles.container}>
      <MapLibreView centerLat={coords.lat} centerLon={coords.lon} hazards={hazards} />

      <TouchableOpacity
        style={[styles.searchPill, Elevation.floating]}
        onPress={() => router.push('/(tabs)/plan')}
        activeOpacity={0.9}
      >
        <Text style={styles.searchText}>Where are you going?</Text>
      </TouchableOpacity>

      <View style={[styles.sheet, Elevation.floating]}>
        <View style={styles.handle} />
        <Text style={styles.nearTitle}>Near you</Text>

        {nearby.length === 0 ? (
          <Text style={styles.emptyText}>No reported hazards near your location.</Text>
        ) : (
          nearby.map((h) => {
            const sev = (h.severity || 'MEDIUM').toUpperCase() as 'LOW' | 'MEDIUM' | 'HIGH';
            const barColor = RiskColors[sev] || RiskColors.MEDIUM;
            return (
              <View key={h.id} style={styles.hazardRow}>
                <View style={[styles.sevBar, { backgroundColor: barColor }]} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.hTitle}>{h.category.replace('_', ' ')}</Text>
                  <Text style={styles.hSub}>
                    {h.road_name || h.landmark || 'Local road'} · {sev.charAt(0) + sev.slice(1).toLowerCase()}
                  </Text>
                </View>
                <Text style={styles.hDist}>{h.distKm.toFixed(1)} km</Text>
              </View>
            );
          })
        )}

        <Button
          label="Report a hazard"
          variant="primary"
          onPress={() => router.push('/(tabs)/report')}
          style={styles.reportBtn}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: BrandColors.background },
  searchPill: {
    position: 'absolute',
    top: 48,
    left: Spacing.md,
    right: Spacing.md,
    minHeight: 52,
    backgroundColor: BrandColors.surfaceElevated,
    borderRadius: Radii.pill,
    paddingHorizontal: Spacing.lg,
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: BrandColors.border,
  },
  searchText: { fontSize: 15, color: BrandColors.secondary, fontWeight: '600' },
  sheet: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: BrandColors.surfaceElevated,
    borderTopLeftRadius: Radii.lg,
    borderTopRightRadius: Radii.lg,
    paddingHorizontal: Spacing.lg,
    paddingTop: 10,
    paddingBottom: Spacing.md,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#CBD5E1',
    alignSelf: 'center',
    marginBottom: 14,
  },
  nearTitle: { ...Typography.h2, marginBottom: 12 },
  emptyText: { ...Typography.caption, marginBottom: 14 },
  hazardRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 14 },
  sevBar: { width: 5, height: 36, borderRadius: 3 },
  hTitle: { fontSize: 15, fontWeight: '700', color: BrandColors.ink, textTransform: 'capitalize' },
  hSub: { fontSize: 13, color: BrandColors.secondary, marginTop: 2 },
  hDist: { fontSize: 15, fontWeight: '700', color: BrandColors.ink, ...Typography.tabular },
  reportBtn: { marginTop: 4, borderRadius: Radii.md },
});
