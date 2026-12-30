import React, { useEffect, useState } from 'react';
import { Image, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import { BrandColors, Radii, Spacing, Typography } from '../constants/theme';
import { api } from '../services/api';
import { Card } from '../components/ui/Card';
import { ErrorState, LoadingState } from '../components/ui/StatusState';

export default function MyReportsScreen() {
  const router = useRouter();
  const [reports, setReports] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = () => {
    setLoading(true);
    setError(null);
    api
      .getMyReports()
      .then(setReports)
      .catch((e) => setError(e.message || 'Sign in to view your reports.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={styles.title}>My Reports</Text>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.back}>Back</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <LoadingState message="Loading your reports..." />
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : reports.length === 0 ? (
        <Card>
          <Text style={styles.empty}>You have not submitted any hazard reports yet.</Text>
        </Card>
      ) : (
        reports.map((r) => (
          <Card key={r.id} style={styles.card}>
            <View style={styles.row}>
              <Text style={styles.cat}>{r.category.replace('_', ' ').toUpperCase()}</Text>
              <Text style={styles.status}>{r.status.toUpperCase()}</Text>
            </View>
            <Text style={styles.meta}>
              {r.road_name || r.address || `${r.latitude.toFixed(4)}, ${r.longitude.toFixed(4)}`}
            </Text>
            {r.photos?.length > 0 && (
              <View style={styles.photoRow}>
                {r.photos.map((url: string, idx: number) => (
                  <Image key={idx} source={{ uri: url }} style={styles.thumb} />
                ))}
              </View>
            )}
          </Card>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: BrandColors.background },
  content: { padding: Spacing.lg, paddingTop: 56, gap: Spacing.md },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { ...Typography.h1 },
  back: { fontSize: 14, fontWeight: '700', color: BrandColors.primary },
  empty: { ...Typography.body, color: BrandColors.secondary },
  card: { gap: 6 },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  cat: { fontSize: 13, fontWeight: '800', color: BrandColors.ink },
  status: { fontSize: 11, fontWeight: '800', color: BrandColors.primary },
  meta: { ...Typography.caption },
  photoRow: { flexDirection: 'row', gap: 8, marginTop: 6 },
  thumb: { width: 64, height: 64, borderRadius: Radii.sm },
});
