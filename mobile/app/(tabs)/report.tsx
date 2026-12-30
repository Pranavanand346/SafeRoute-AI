import React, { useEffect, useState } from 'react';
import {
  Alert,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import * as Location from 'expo-location';
import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';
import { BrandColors, Fonts, Typography } from '../../constants/theme';
import { api, getOfflineCache, setOfflineCache } from '../../services/api';
import { MapLibreView } from '../../components/MapLibreView';

const CATEGORIES = [
  { id: 'pothole', label: 'Pothole' },
  { id: 'waterlogging', label: 'Water logging' },
  { id: 'road_damage', label: 'Road damage' },
  { id: 'accident', label: 'Accident' },
  { id: 'poor_lighting', label: 'Poor lighting' },
  { id: 'road_obstruction', label: 'Obstruction' },
  { id: 'fallen_tree', label: 'Fallen tree' },
  { id: 'other', label: 'Other' },
];

export default function ReportHazardScreen() {
  const [category, setCategory] = useState('pothole');
  const [severity, setSeverity] = useState<'LOW' | 'MEDIUM' | 'HIGH'>('HIGH');
  const [coords, setCoords] = useState({ lat: 12.9716, lon: 80.0432 });
  const [accuracyM, setAccuracyM] = useState<number | null>(null);
  const [photos, setPhotos] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') return;
      try {
        const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
        setCoords({ lat: loc.coords.latitude, lon: loc.coords.longitude });
        setAccuracyM(loc.coords.accuracy ? Math.round(loc.coords.accuracy) : null);
      } catch {}
    })();
  }, []);

  const pickPhoto = async (useCamera: boolean) => {
    if (photos.length >= 5) {
      Alert.alert('Limit Reached', 'Maximum 5 photos per report.');
      return;
    }
    const perm = useCamera
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (perm.status !== 'granted') {
      Alert.alert('Permission Required', 'Please grant camera/gallery access.');
      return;
    }
    const res = useCamera
      ? await ImagePicker.launchCameraAsync({ quality: 0.8 })
      : await ImagePicker.launchImageLibraryAsync({
          allowsMultipleSelection: true,
          selectionLimit: 5 - photos.length,
          quality: 0.8,
        });
    if (res.canceled) return;
    const next: string[] = [];
    for (const a of res.assets.slice(0, 5 - photos.length)) {
      const m = await ImageManipulator.manipulateAsync(
        a.uri,
        [{ resize: { width: 1600 } }],
        { compress: 0.8, format: ImageManipulator.SaveFormat.JPEG }
      );
      next.push(m.uri);
    }
    setPhotos((p) => [...p, ...next]);
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    const uploadedKeys: string[] = [];
    for (const uri of photos) {
      try {
        const up = await api.uploadHazardPhoto(uri);
        uploadedKeys.push(up.object_key);
      } catch {}
    }
    const payload = {
      category,
      severity,
      photo_urls: uploadedKeys,
      idempotency_key: `rep_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      latitude: coords.lat,
      longitude: coords.lon,
    };
    try {
      await api.submitReport(payload);
      Alert.alert('Report Submitted', 'Status: Pending authority verification.');
      setPhotos([]);
    } catch {
      const existing = (await getOfflineCache<any[]>('queued_reports'))?.data || [];
      await setOfflineCache('queued_reports', [...existing, payload]);
      Alert.alert('Saved Offline', 'Queued locally for submission when connectivity returns.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.topRow}>
        <Text style={styles.brand}>SAFEROUTE</Text>
        <Text style={styles.tag}>NEW REPORT</Text>
      </View>

      <View style={styles.mapBox}>
        <MapLibreView centerLat={coords.lat} centerLon={coords.lon} />
      </View>

      <View style={styles.addrBox}>
        <Text style={styles.addrTitle}>SELECTED LOCATION</Text>
        <Text style={styles.addrSub}>
          {coords.lat.toFixed(5)}, {coords.lon.toFixed(5)}
          {accuracyM ? ` / ACCURATE TO ${accuracyM} M` : ''}
        </Text>
      </View>

      <View style={styles.photoRow}>
        <TouchableOpacity style={[styles.photoBtn, styles.camBtn]} onPress={() => pickPhoto(true)}>
          <Text style={styles.photoTxt}>+ Camera</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.photoBtn} onPress={() => pickPhoto(false)}>
          <Text style={styles.photoTxt}>+ Gallery</Text>
        </TouchableOpacity>
      </View>

      {photos.length > 0 && (
        <View style={styles.thumbRow}>
          {photos.map((uri, i) => (
            <Image key={i} source={{ uri }} style={styles.thumb} />
          ))}
        </View>
      )}

      <Text style={styles.secLabel}>01 / HAZARD TYPE</Text>
      <View style={styles.catGrid}>
        {CATEGORIES.map((c) => {
          const active = category === c.id;
          return (
            <TouchableOpacity
              key={c.id}
              style={[styles.catTile, active && styles.catTileActive]}
              onPress={() => setCategory(c.id)}
            >
              <Text style={[styles.catTxt, active && styles.catTxtActive]}>{c.label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <Text style={styles.secLabel}>02 / SEVERITY</Text>
      <View style={styles.sevRow}>
        {(['LOW', 'MEDIUM', 'HIGH'] as const).map((s) => {
          const active = severity === s;
          return (
            <TouchableOpacity
              key={s}
              style={[styles.sevBtn, active && { backgroundColor: BrandColors.primary }]}
              onPress={() => setSeverity(s)}
            >
              <Text style={styles.sevTxt}>{s.charAt(0) + s.slice(1).toLowerCase()}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <TouchableOpacity style={styles.submitBtn} onPress={handleSubmit} disabled={submitting}>
        <Text style={styles.submitTxt}>{submitting ? 'SUBMITTING...' : 'SUBMIT REPORT →'}</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: BrandColors.background },
  content: { paddingTop: 42, paddingBottom: 24 },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1.5,
    borderColor: BrandColors.ink,
  },
  brand: { fontFamily: Fonts.display, fontSize: 18, color: BrandColors.ink },
  tag: { fontFamily: Fonts.mono, fontSize: 11, color: BrandColors.ink },
  mapBox: { height: 180, borderBottomWidth: 1.5, borderColor: BrandColors.ink },
  addrBox: { paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1.5, borderColor: BrandColors.ink },
  addrTitle: { fontFamily: Fonts.display, fontSize: 22, color: BrandColors.ink },
  addrSub: { fontFamily: Fonts.mono, fontSize: 11, color: BrandColors.ink, marginTop: 2, ...Typography.tabular },
  photoRow: { flexDirection: 'row', borderBottomWidth: 1.5, borderColor: BrandColors.ink },
  photoBtn: { flex: 1, minHeight: 52, justifyContent: 'center', alignItems: 'center' },
  camBtn: { backgroundColor: BrandColors.accent, borderRightWidth: 1.5, borderColor: BrandColors.ink },
  photoTxt: { fontFamily: Fonts.bodyBold, fontSize: 14, color: BrandColors.ink },
  thumbRow: { flexDirection: 'row', gap: 8, padding: 12, borderBottomWidth: 1.5, borderColor: BrandColors.ink },
  thumb: { width: 52, height: 52, borderWidth: 1, borderColor: BrandColors.ink },
  secLabel: { fontFamily: Fonts.mono, fontSize: 11, color: BrandColors.ink, paddingHorizontal: 16, paddingVertical: 10 },
  catGrid: { flexDirection: 'row', flexWrap: 'wrap', borderTopWidth: 1.5, borderColor: BrandColors.ink },
  catTile: {
    width: '25%',
    minHeight: 54,
    borderRightWidth: 1.5,
    borderBottomWidth: 1.5,
    borderColor: BrandColors.ink,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 4,
  },
  catTileActive: { backgroundColor: BrandColors.ink },
  catTxt: { fontFamily: Fonts.bodyBold, fontSize: 12, color: BrandColors.ink, textAlign: 'center' },
  catTxtActive: { color: BrandColors.background },
  sevRow: { flexDirection: 'row', borderTopWidth: 1.5, borderBottomWidth: 1.5, borderColor: BrandColors.ink },
  sevBtn: {
    flex: 1,
    minHeight: 48,
    justifyContent: 'center',
    alignItems: 'center',
    borderRightWidth: 1.5,
    borderColor: BrandColors.ink,
  },
  sevTxt: { fontFamily: Fonts.bodyBold, fontSize: 14, color: BrandColors.ink },
  submitBtn: {
    minHeight: 56,
    backgroundColor: BrandColors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 16,
    borderTopWidth: 1.5,
    borderBottomWidth: 1.5,
    borderColor: BrandColors.ink,
  },
  submitTxt: { fontFamily: Fonts.display, fontSize: 22, color: BrandColors.ink },
});
