import React, { useState } from 'react';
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
import { useRouter } from 'expo-router';
import { BrandColors, Radii, Spacing, Typography } from '../../constants/theme';
import { api, getOfflineCache, setOfflineCache } from '../../services/api';
import { searchDestination } from '../../services/geocoding';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Chip } from '../../components/ui/Chip';
import { Input } from '../../components/ui/Input';

const CATEGORIES = [
  'pothole',
  'waterlogging',
  'road_damage',
  'accident',
  'poor_lighting',
  'road_obstruction',
  'fallen_tree',
  'other',
];

interface PhotoItem {
  uri: string;
  objectKey?: string;
  status: 'pending' | 'uploading' | 'uploaded' | 'error';
  error?: string;
}

export default function ReportHazardScreen() {
  const router = useRouter();
  const [category, setCategory] = useState('pothole');
  const [severity, setSeverity] = useState<'LOW' | 'MEDIUM' | 'HIGH'>('MEDIUM');
  const [roadName, setRoadName] = useState('');
  const [landmark, setLandmark] = useState('');
  const [addressQuery, setAddressQuery] = useState('');
  const [coords, setCoords] = useState<{ lat: number; lon: number } | null>(null);
  const [description, setDescription] = useState('');
  const [photos, setPhotos] = useState<PhotoItem[]>([]);
  const [submitting, setSubmitting] = useState(false);

  const compressImage = async (uri: string): Promise<string> => {
    const result = await ImageManipulator.manipulateAsync(
      uri,
      [{ resize: { width: 1600 } }],
      { compress: 0.8, format: ImageManipulator.SaveFormat.JPEG }
    );
    return result.uri;
  };

  const handlePickPhotos = async (useCamera: boolean) => {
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

    const added: PhotoItem[] = [];
    for (const asset of res.assets.slice(0, 5 - photos.length)) {
      const compressed = await compressImage(asset.uri);
      added.push({ uri: compressed, status: 'pending' });
    }
    setPhotos((prev) => [...prev, ...added]);
  };

  const uploadSinglePhoto = async (index: number): Promise<string | null> => {
    setPhotos((prev) =>
      prev.map((p, i) => (i === index ? { ...p, status: 'uploading', error: undefined } : p))
    );
    try {
      const res = await api.uploadHazardPhoto(photos[index].uri);
      setPhotos((prev) =>
        prev.map((p, i) =>
          i === index ? { ...p, status: 'uploaded', objectKey: res.object_key } : p
        )
      );
      return res.object_key;
    } catch (e: any) {
      setPhotos((prev) =>
        prev.map((p, i) =>
          i === index ? { ...p, status: 'error', error: e.message || 'Upload failed' } : p
        )
      );
      return null;
    }
  };

  const detectGps = async () => {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('GPS Denied', 'Search an address below to set the hazard location.');
      return;
    }
    const loc = await Location.getCurrentPositionAsync({});
    setCoords({ lat: loc.coords.latitude, lon: loc.coords.longitude });
  };

  const searchAddress = async () => {
    if (!addressQuery.trim()) return;
    try {
      const results = await searchDestination(addressQuery);
      if (results.length > 0) {
        setCoords({ lat: results[0].lat, lon: results[0].lon });
        setAddressQuery(results[0].label);
      } else {
        Alert.alert('Not Found', 'No matching address found.');
      }
    } catch (e: any) {
      Alert.alert('Search Failed', e.message || 'Unable to geocode address.');
    }
  };

  const handleSubmit = async () => {
    if (!coords) {
      Alert.alert('Location Required', 'Tap Use GPS or Search Address first.');
      return;
    }
    setSubmitting(true);
    const uploadedKeys: string[] = [];
    for (let i = 0; i < photos.length; i++) {
      if (photos[i].objectKey) {
        uploadedKeys.push(photos[i].objectKey!);
      } else {
        const key = await uploadSinglePhoto(i);
        if (key) uploadedKeys.push(key);
      }
    }

    const payload = {
      category,
      severity,
      road_name: roadName.trim() || undefined,
      landmark: landmark.trim() || undefined,
      address: addressQuery.trim() || undefined,
      description: description.trim() || undefined,
      photo_urls: uploadedKeys,
      idempotency_key: `rep_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      latitude: coords.lat,
      longitude: coords.lon,
    };

    try {
      await api.submitReport(payload);
      Alert.alert('Report Submitted', 'Status: Pending authority verification.');
      setDescription('');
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
      <View style={styles.headerRow}>
        <Text style={styles.title}>Report Road Hazard</Text>
        <TouchableOpacity onPress={() => router.push('/my-reports' as any)}>
          <Text style={styles.myReportsLink}>My Reports</Text>
        </TouchableOpacity>
      </View>

      <Card>
        <Text style={styles.noticeText}>
          Only submit hazard reports when your vehicle is safely stopped.
        </Text>
      </Card>

      <Text style={styles.sectionLabel}>CATEGORY</Text>
      <View style={styles.grid}>
        {CATEGORIES.map((c) => (
          <Chip
            key={c}
            label={c.replace('_', ' ')}
            selected={category === c}
            onPress={() => setCategory(c)}
          />
        ))}
      </View>

      <Text style={styles.sectionLabel}>SEVERITY</Text>
      <View style={styles.grid}>
        {(['LOW', 'MEDIUM', 'HIGH'] as const).map((s) => (
          <Chip key={s} label={s} selected={severity === s} onPress={() => setSeverity(s)} />
        ))}
      </View>

      <Text style={styles.sectionLabel}>LOCATION (MANDATORY)</Text>
      <View style={styles.locRow}>
        <Button label="Use GPS" variant="secondary" onPress={detectGps} style={{ flex: 1 }} />
        <Button label="Search Addr" variant="secondary" onPress={searchAddress} style={{ flex: 1 }} />
      </View>
      <Input
        placeholder="Address or area name..."
        value={addressQuery}
        onChangeText={setAddressQuery}
      />
      {coords ? (
        <Text style={styles.coordsText}>
          Selected: {coords.lat.toFixed(5)}, {coords.lon.toFixed(5)}
        </Text>
      ) : null}

      <Input label="ROAD NAME" placeholder="e.g. NH-32 / GST Road" value={roadName} onChangeText={setRoadName} />
      <Input label="NEARBY LANDMARK" placeholder="e.g. Near Chengalpattu Toll" value={landmark} onChangeText={setLandmark} />
      <Input
        label="DESCRIPTION (OPTIONAL)"
        multiline
        numberOfLines={3}
        placeholder="Describe the hazard..."
        value={description}
        onChangeText={setDescription}
        style={styles.textarea}
      />

      <Text style={styles.sectionLabel}>PHOTOS ({photos.length}/5)</Text>
      <View style={styles.locRow}>
        <Button label="Camera" variant="secondary" onPress={() => handlePickPhotos(true)} style={{ flex: 1 }} />
        <Button label="Gallery" variant="secondary" onPress={() => handlePickPhotos(false)} style={{ flex: 1 }} />
      </View>

      <View style={styles.photoRow}>
        {photos.map((p, idx) => (
          <View key={`${p.uri}-${idx}`} style={styles.photoWrap}>
            <Image source={{ uri: p.uri }} style={styles.thumb} />
            <Text style={styles.photoStatus}>{p.status}</Text>
            <TouchableOpacity
              style={styles.removeBtn}
              onPress={() => setPhotos((prev) => prev.filter((_, i) => i !== idx))}
            >
              <Text style={styles.removeText}>✕</Text>
            </TouchableOpacity>
          </View>
        ))}
      </View>

      <Button label="Submit Hazard Report" variant="accent" loading={submitting} onPress={handleSubmit} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: BrandColors.background },
  content: { padding: Spacing.lg, paddingTop: 56, gap: Spacing.sm, paddingBottom: 40 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { ...Typography.h1 },
  myReportsLink: { fontSize: 13, fontWeight: '700', color: BrandColors.primary },
  noticeText: { ...Typography.body, color: BrandColors.secondary },
  sectionLabel: { ...Typography.caption, letterSpacing: 0.8, marginTop: 6 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  locRow: { flexDirection: 'row', gap: Spacing.sm },
  coordsText: { ...Typography.caption, ...Typography.tabular, color: BrandColors.success },
  textarea: { minHeight: 88, textAlignVertical: 'top' },
  photoRow: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm, marginVertical: 6 },
  photoWrap: { width: 84, alignItems: 'center' },
  thumb: { width: 80, height: 80, borderRadius: Radii.sm },
  photoStatus: { fontSize: 10, color: BrandColors.secondary, marginTop: 2 },
  removeBtn: {
    position: 'absolute',
    top: -6,
    right: -2,
    backgroundColor: BrandColors.danger,
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  removeText: { color: BrandColors.white, fontSize: 11, fontWeight: '800' },
});
