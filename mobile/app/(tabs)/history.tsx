import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { BrandColors, Card3DShadow, Radii, Spacing } from '../../constants/theme';
import { api, getOfflineCache } from '../../services/api';

export default function HistoryScreen() {
  const [journeys, setJourneys] = useState<any[]>([]);
  const [hazardsCache, setHazardsCache] = useState<{ count: number; cachedAt: string } | null>(null);

  useEffect(() => {
    api.getJourneys().then(setJourneys).catch(() => setJourneys([]));
    getOfflineCache<any[]>('hazards').then((h) => {
      if (h) setHazardsCache({ count: h.data.length, cachedAt: h.cachedAt });
    });
  }, []);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Journey History</Text>

      {journeys.length === 0 ? (
        <View style={[styles.card, Card3DShadow]}>
          <Text style={styles.cardTitle}>No Saved Journeys</Text>
          <Text style={styles.cardSub}>Sign in and start navigation to record your journeys.</Text>
        </View>
      ) : (
        journeys.map((j) => (
          <View key={j.id} style={[styles.card, Card3DShadow]}>
            <Text style={styles.cardTitle}>
              Journey #{j.id} • {new Date(j.started_at).toLocaleString()}
            </Text>
            <Text style={styles.cardSub}>
              {j.selected_route_summary?.distance_km
                ? `${j.selected_route_summary.distance_km} km • ${j.selected_route_summary.duration_min} min • Risk: ${j.selected_route_summary.max_segment_risk || 'UNKNOWN'}`
                : 'Route summary unavailable'}
            </Text>
          </View>
        ))
      )}

      <View style={[styles.card, Card3DShadow]}>
        <Text style={styles.cardTitle}>Offline Hazard Cache</Text>
        <Text style={styles.cardSub}>
          {hazardsCache
            ? `${hazardsCache.count} reports cached • ${new Date(hazardsCache.cachedAt).toLocaleString()}`
            : 'No cached hazard reports yet'}
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: BrandColors.midnightTeal },
  content: { padding: Spacing.lg, paddingTop: 56 },
  title: { fontSize: 26, fontWeight: '900', color: BrandColors.textLight, marginBottom: Spacing.lg },
  card: {
    backgroundColor: BrandColors.surfaceCard,
    padding: Spacing.md,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: BrandColors.borderGlow,
    marginBottom: Spacing.md,
  },
  cardTitle: { fontSize: 15, fontWeight: '800', color: BrandColors.brightCyan },
  cardSub: { fontSize: 13, color: BrandColors.textMuted, marginTop: 4 },
});
