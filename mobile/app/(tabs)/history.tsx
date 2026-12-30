import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { BrandColors, Fonts, Typography } from '../../constants/theme';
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
      <View style={styles.topRow}>
        <Text style={styles.brand}>SAFEROUTE</Text>
        <Text style={styles.tag}>HISTORY</Text>
      </View>

      {journeys.length === 0 ? (
        <View style={styles.row}>
          <Text style={styles.title}>NO SAVED JOURNEYS</Text>
          <Text style={styles.sub}>Sign in and start navigation to record your trips.</Text>
        </View>
      ) : (
        journeys.map((j) => (
          <View key={j.id} style={styles.row}>
            <Text style={styles.title}>TRIP #{j.id}</Text>
            <Text style={styles.sub}>
              {new Date(j.started_at).toLocaleString()} •{' '}
              {j.selected_route_summary?.distance_km ? `${j.selected_route_summary.distance_km} KM` : 'SAVED'}
            </Text>
          </View>
        ))
      )}

      <View style={styles.row}>
        <Text style={styles.title}>OFFLINE CACHE</Text>
        <Text style={styles.sub}>
          {hazardsCache
            ? `${hazardsCache.count} REPORTS CACHED • ${new Date(hazardsCache.cachedAt).toLocaleString()}`
            : 'NO CACHED HAZARDS YET'}
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: BrandColors.background },
  content: { paddingTop: 42 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 10, borderBottomWidth: 1.5, borderColor: BrandColors.ink },
  brand: { fontFamily: Fonts.display, fontSize: 18, color: BrandColors.ink },
  tag: { fontFamily: Fonts.mono, fontSize: 11, color: BrandColors.ink },
  row: { padding: 16, borderBottomWidth: 1.5, borderColor: BrandColors.ink },
  title: { fontFamily: Fonts.display, fontSize: 20, color: BrandColors.ink, ...Typography.tabular },
  sub: { fontFamily: Fonts.mono, fontSize: 11, color: BrandColors.ink, marginTop: 4 },
});
