import React, { useEffect, useState } from 'react';
import { Image, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import { BrandColors, Fonts } from '../constants/theme';
import { api } from '../services/api';

export default function MyReportsScreen() {
  const router = useRouter();
  const [reports, setReports] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = () => {
    setLoading(true); setError(null);
    api.getMyReports().then(setReports).catch((e) => setError(e.message || 'Sign in to view reports.')).finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.topRow}>
        <Text style={styles.brand}>MY REPORTS</Text>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.back}>BACK →</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={styles.row}><Text style={styles.meta}>LOADING...</Text></View>
      ) : error ? (
        <View style={styles.row}><Text style={styles.meta}>{error.toUpperCase()}</Text></View>
      ) : reports.length === 0 ? (
        <View style={styles.row}><Text style={styles.meta}>NO REPORTS SUBMITTED YET.</Text></View>
      ) : (
        reports.map((r) => (
          <View key={r.id} style={styles.row}>
            <View style={styles.between}>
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
          </View>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: BrandColors.background },
  content: { paddingTop: 42 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 10, borderBottomWidth: 1.5, borderColor: BrandColors.ink },
  brand: { fontFamily: Fonts.display, fontSize: 20, color: BrandColors.ink },
  back: { fontFamily: Fonts.mono, fontSize: 12, color: BrandColors.primary },
  row: { padding: 16, borderBottomWidth: 1.5, borderColor: BrandColors.ink },
  between: { flexDirection: 'row', justifyContent: 'space-between' },
  cat: { fontFamily: Fonts.display, fontSize: 20, color: BrandColors.ink },
  status: { fontFamily: Fonts.mono, fontSize: 11, color: BrandColors.primary },
  meta: { fontFamily: Fonts.mono, fontSize: 11, color: BrandColors.ink, marginTop: 4 },
  photoRow: { flexDirection: 'row', gap: 8, marginTop: 8 },
  thumb: { width: 64, height: 64, borderWidth: 1.5, borderColor: BrandColors.ink },
});
