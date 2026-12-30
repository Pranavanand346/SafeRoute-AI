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
import { BrandColors, Elevation, Radii, Spacing, Typography } from '../../constants/theme';
import { api, getOfflineCache, setOfflineCache } from '../../services/api';
import { MapLibreView } from '../../components/MapLibreView';
import { Button } from '../../components/ui/Button';

const CATEGORIES = [
  { id: 'pothole', label: 'Pothole' },
  { id: 'waterlogging', label: 'Water\nlogging' },
  { id: 'road_damage', label: 'Road\ndamage' },
  { id: 'accident', label: 'Accident' },
  { id: 'poor_lighting', label: 'Poor\nlighting' },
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
    <View style={styles.container}>
      <View style={styles.mapPreview}>
        <MapLibreView centerLat={coords.lat} centerLon={coords.lon} />
        <View style={styles.centerPin}>
          <View style={styles.pinHead} />
          <View style={styles.pinTip} />
        </View>
      </View>

      <ScrollView style={[styles.sheet, Elevation.floating]} contentContainerStyle={styles.sheetContent}>
        <Text style={styles.addrTitle}>Selected Location</Text>
        <Text style={styles.addrSub}>
          {coords.lat.toFixed(5)}, {coords.lon.toFixed(5)}
          {accuracyM ? ` · accurate to ${accuracyM} m` : ''}
        </Text>

        <View style={styles.photoBtns}>
          <TouchableOpacity style={[styles.photoBox, styles.cameraBox]} onPress={() => pickPhoto(true)}>
            <Text style={styles.cameraTxt}>+ Camera</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.photoBox} onPress={() => pickPhoto(false)}>
            <Text style={styles.galleryTxt}>+ Gallery</Text>
          </TouchableOpacity>
        </View>

        {photos.length > 0 && (
          <View style={styles.thumbRow}>
            {photos.map((uri, i) => (
              <Image key={i} source={{ uri }} style={styles.thumb} />
            ))}
          </View>
        )}

        <Text style={styles.secLabel}>Hazard type</Text>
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

        <Text style={styles.secLabel}>Severity</Text>
        <View style={styles.sevTrack}>
          {(['LOW', 'MEDIUM', 'HIGH'] as const).map((s) => {
            const active = severity === s;
            return (
              <TouchableOpacity
                key={s}
                style={[
                  styles.sevBtn,
                  active && {
                    backgroundColor:
                      s === 'HIGH' ? BrandColors.danger : s === 'MEDIUM' ? BrandColors.accent : BrandColors.primary,
                  },
                ]}
                onPress={() => setSeverity(s)}
              >
                <Text style={[styles.sevTxt, active && { color: '#FFFFFF' }]}>
                  {s.charAt(0) + s.slice(1).toLowerCase()}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <Button
          label="Submit report"
          variant="primary"
          loading={submitting}
          onPress={handleSubmit}
          style={styles.submitBtn}
        />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: BrandColors.background },
  mapPreview: { height: '26%', position: 'relative' },
  centerPin: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    marginLeft: -12,
    marginTop: -28,
    alignItems: 'center',
  },
  pinHead: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: BrandColors.primary,
    borderWidth: 3,
    borderColor: '#FFFFFF',
  },
  pinTip: {
    width: 4,
    height: 8,
    backgroundColor: BrandColors.primary,
    marginTop: -2,
  },
  sheet: {
    flex: 1,
    backgroundColor: BrandColors.surfaceElevated,
    borderTopLeftRadius: Radii.lg,
    borderTopRightRadius: Radii.lg,
    marginTop: -16,
  },
  sheetContent: { padding: Spacing.lg, paddingBottom: 32 },
  addrTitle: { ...Typography.h2 },
  addrSub: { ...Typography.caption, ...Typography.tabular, marginTop: 2, marginBottom: Spacing.md },
  photoBtns: { flexDirection: 'row', gap: 12, marginBottom: Spacing.md },
  photoBox: {
    flex: 1,
    height: 76,
    borderRadius: Radii.md,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: '#CBD5E1',
    backgroundColor: '#F8FAFC',
    justifyContent: 'center',
    alignItems: 'center',
  },
  cameraBox: { borderColor: BrandColors.primary, backgroundColor: '#F0F9FA' },
  cameraTxt: { color: BrandColors.primary, fontWeight: '700', fontSize: 13 },
  galleryTxt: { color: BrandColors.secondary, fontWeight: '700', fontSize: 13 },
  thumbRow: { flexDirection: 'row', gap: 8, marginBottom: Spacing.md },
  thumb: { width: 52, height: 52, borderRadius: Radii.sm },
  secLabel: { fontSize: 14, fontWeight: '700', color: BrandColors.ink, marginBottom: 10, marginTop: 6 },
  catGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: Spacing.md },
  catTile: {
    width: '23%',
    minHeight: 54,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: BrandColors.border,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 4,
  },
  catTileActive: { backgroundColor: '#102026', borderColor: '#102026' },
  catTxt: { fontSize: 11, fontWeight: '600', color: BrandColors.ink, textAlign: 'center' },
  catTxtActive: { color: '#FFFFFF' },
  sevTrack: {
    flexDirection: 'row',
    backgroundColor: '#F1F5F9',
    borderRadius: Radii.md,
    padding: 4,
    marginBottom: Spacing.lg,
  },
  sevBtn: {
    flex: 1,
    minHeight: 42,
    borderRadius: Radii.sm,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sevTxt: { fontSize: 13, fontWeight: '700', color: BrandColors.ink },
  submitBtn: { borderRadius: Radii.md },
});
