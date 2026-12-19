import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import * as Location from 'expo-location';
import { useRouter } from 'expo-router';
import { BrandColors, Card3DShadow, Radii, Spacing } from '../../constants/theme';
import { api } from '../../services/api';
import { useNavigationState } from '../../context/NavigationContext';

export default function HomeScreen() {
  const router = useRouter();
  const { vehicle } = useNavigationState();
  const [userName, setUserName] = useState<string>('Rider');
  const [gpsText, setGpsText] = useState<string>('Checking GPS...');
  const [journeys, setJourneys] = useState<any[]>([]);

  useEffect(() => {
    api.getMe().then((u) => setUserName(u.full_name.split(' ')[0])).catch(() => {});
    api.getJourneys().then(setJourneys).catch(() => setJourneys([]));
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setGpsText('GPS permission denied');
        return;
      }
      try {
        const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
        setGpsText(`GPS Active (${loc.coords.latitude.toFixed(3)}, ${loc.coords.longitude.toFixed(3)})`);
      } catch {
        setGpsText('GPS unavailable');
      }
    })();
  }, []);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <View>
          <Text style={styles.brand}>SAFEROUTE AI</Text>
          <Text style={styles.greeting}>Hello, {userName}</Text>
        </View>
        <TouchableOpacity style={styles.profileBtn} onPress={() => router.push('/(tabs)/profile')}>
          <Text style={styles.profileText}>{userName[0]?.toUpperCase() || 'R'}</Text>
        </TouchableOpacity>
      </View>

      <View style={[styles.gpsCard, Card3DShadow]}>
        <Text style={styles.gpsLabel}>{gpsText}</Text>
        <Text style={styles.vehicleLabel}>Active Vehicle: {vehicle.replace('_', ' ').toUpperCase()}</Text>
      </View>

      <TouchableOpacity style={[styles.searchBar, Card3DShadow]} onPress={() => router.push('/(tabs)/plan')}>
        <Text style={styles.searchPlaceholder}>Where are you heading? Search destination...</Text>
      </TouchableOpacity>

      <Text style={styles.sectionTitle}>QUICK ACTIONS</Text>
      <View style={styles.grid}>
        {[
          { title: 'Plan Journey', sub: 'Risk-aware routes', route: '/(tabs)/plan', accent: BrandColors.electricLime },
          { title: 'Report Hazard', sub: 'Potholes & flooding', route: '/(tabs)/report', accent: BrandColors.brightCyan },
          { title: 'My Vehicles', sub: 'Switch or add', route: '/(tabs)/vehicles', accent: BrandColors.softLavender },
          { title: 'History', sub: `${journeys.length} saved trips`, route: '/(tabs)/history', accent: BrandColors.icyBlue },
        ].map((item) => (
          <TouchableOpacity
            key={item.title}
            style={[styles.actionCard, Card3DShadow]}
            onPress={() => router.push(item.route as any)}
          >
            <Text style={[styles.actionTitle, { color: item.accent }]}>{item.title}</Text>
            <Text style={styles.actionSub}>{item.sub}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={styles.sectionTitle}>RECENT JOURNEYS</Text>
      {journeys.length === 0 ? (
        <View style={[styles.emptyCard, Card3DShadow]}>
          <Text style={styles.emptyText}>No saved journeys yet. Plan a route to get started.</Text>
        </View>
      ) : (
        journeys.slice(0, 3).map((j) => (
          <View key={j.id} style={[styles.journeyCard, Card3DShadow]}>
            <Text style={styles.journeyTitle}>
              Trip #{j.id} • {new Date(j.started_at).toLocaleDateString()}
            </Text>
            <Text style={styles.journeySub}>
              {j.selected_route_summary?.distance_km ? `${j.selected_route_summary.distance_km} km` : 'Saved route'}
            </Text>
          </View>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: BrandColors.midnightTeal },
  content: { padding: Spacing.lg, paddingTop: 56 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: Spacing.lg },
  brand: { color: BrandColors.electricLime, fontSize: 12, fontWeight: '900', letterSpacing: 1.5 },
  greeting: { color: BrandColors.textLight, fontSize: 28, fontWeight: '900', marginTop: 2 },
  profileBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: BrandColors.surfaceCard,
    borderWidth: 1,
    borderColor: BrandColors.borderGlow,
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileText: { color: BrandColors.electricLime, fontWeight: '900', fontSize: 16 },
  gpsCard: {
    backgroundColor: BrandColors.surfaceCard,
    padding: Spacing.md,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: BrandColors.borderGlow,
    marginBottom: Spacing.md,
  },
  gpsLabel: { color: BrandColors.brightCyan, fontSize: 12, fontWeight: '700' },
  vehicleLabel: { color: BrandColors.icyBlue, fontSize: 13, fontWeight: '800', marginTop: 4 },
  searchBar: {
    backgroundColor: BrandColors.surfaceDark,
    padding: Spacing.md,
    borderRadius: Radii.pill,
    borderWidth: 1,
    borderColor: BrandColors.electricLime,
    marginBottom: Spacing.lg,
  },
  searchPlaceholder: { color: BrandColors.icyBlue, fontSize: 14, fontWeight: '600' },
  sectionTitle: { color: BrandColors.textMuted, fontSize: 11, fontWeight: '800', letterSpacing: 1.2, marginBottom: Spacing.sm },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: Spacing.lg },
  actionCard: {
    width: '48%',
    backgroundColor: BrandColors.surfaceCard,
    padding: Spacing.md,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: BrandColors.borderGlow,
  },
  actionTitle: { fontSize: 15, fontWeight: '800' },
  actionSub: { color: BrandColors.textMuted, fontSize: 12, marginTop: 4 },
  emptyCard: {
    backgroundColor: BrandColors.surfaceCard,
    padding: Spacing.md,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: BrandColors.borderGlow,
  },
  emptyText: { color: BrandColors.textMuted, fontSize: 13 },
  journeyCard: {
    backgroundColor: BrandColors.surfaceCard,
    padding: Spacing.md,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: BrandColors.borderGlow,
    marginBottom: Spacing.sm,
  },
  journeyTitle: { color: BrandColors.textLight, fontSize: 14, fontWeight: '700' },
  journeySub: { color: BrandColors.brightCyan, fontSize: 12, marginTop: 2 },
});
