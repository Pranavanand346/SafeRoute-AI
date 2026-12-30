import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import * as Location from 'expo-location';
import { useRouter } from 'expo-router';
import { BrandColors, Elevation, Radii, Spacing, Typography } from '../../constants/theme';
import { api } from '../../services/api';
import { useNavigationState } from '../../context/NavigationContext';
import { MapLibreView } from '../../components/MapLibreView';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';

export default function HomeScreen() {
  const router = useRouter();
  const { vehicle } = useNavigationState();
  const [coords, setCoords] = useState({ lat: 12.6819, lon: 79.9888 });
  const [gpsText, setGpsText] = useState('Locating...');
  const [hazards, setHazards] = useState<any[]>([]);

  useEffect(() => {
    api.getReports().then(setHazards).catch(() => setHazards([]));
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setGpsText('GPS permission denied');
        return;
      }
      try {
        const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
        setCoords({ lat: loc.coords.latitude, lon: loc.coords.longitude });
        setGpsText('Live GPS');
      } catch {
        setGpsText('GPS unavailable');
      }
    })();
  }, []);

  return (
    <View style={styles.container}>
      <MapLibreView centerLat={coords.lat} centerLon={coords.lon} hazards={hazards} />

      <View style={[styles.topBar, Elevation.floating]}>
        <View>
          <Text style={styles.brand}>SAFEROUTE AI</Text>
          <Text style={styles.gps}>{gpsText} • {vehicle.replace('_', ' ')}</Text>
        </View>
        <TouchableOpacity style={styles.profileBtn} onPress={() => router.push('/(tabs)/profile')}>
          <Text style={styles.profileText}>Me</Text>
        </TouchableOpacity>
      </View>

      <Card elevated style={styles.sheet}>
        <TouchableOpacity
          style={styles.searchBar}
          onPress={() => router.push('/(tabs)/plan')}
          activeOpacity={0.85}
        >
          <Text style={styles.searchText}>Search destination...</Text>
        </TouchableOpacity>

        <Button
          label="Plan Safe Route"
          variant="primary"
          onPress={() => router.push('/(tabs)/plan')}
        />

        <View style={styles.quickRow}>
          <TouchableOpacity style={styles.quickLink} onPress={() => router.push('/(tabs)/report')}>
            <Text style={styles.quickText}>Report Hazard</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.quickLink} onPress={() => router.push('/(tabs)/vehicles')}>
            <Text style={styles.quickText}>Vehicles</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.quickLink} onPress={() => router.push('/(tabs)/history')}>
            <Text style={styles.quickText}>History</Text>
          </TouchableOpacity>
        </View>
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: BrandColors.background },
  topBar: {
    position: 'absolute',
    top: 48,
    left: Spacing.md,
    right: Spacing.md,
    backgroundColor: BrandColors.surface,
    borderRadius: Radii.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: BrandColors.border,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  brand: { fontSize: 12, fontWeight: '800', color: BrandColors.primary, letterSpacing: 1 },
  gps: { ...Typography.caption, marginTop: 2, textTransform: 'capitalize' },
  profileBtn: {
    minWidth: 48,
    minHeight: 48,
    borderRadius: Radii.pill,
    backgroundColor: BrandColors.background,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: BrandColors.border,
  },
  profileText: { fontSize: 13, fontWeight: '700', color: BrandColors.ink },
  sheet: {
    position: 'absolute',
    bottom: Spacing.md,
    left: Spacing.md,
    right: Spacing.md,
    gap: Spacing.sm,
  },
  searchBar: {
    minHeight: 48,
    backgroundColor: BrandColors.surfaceElevated,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: BrandColors.border,
    paddingHorizontal: Spacing.md,
    justifyContent: 'center',
  },
  searchText: { fontSize: 14, color: BrandColors.secondary, fontWeight: '600' },
  quickRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 4,
  },
  quickLink: { minHeight: 48, justifyContent: 'center', paddingHorizontal: 8 },
  quickText: { fontSize: 13, fontWeight: '700', color: BrandColors.primary },
});
