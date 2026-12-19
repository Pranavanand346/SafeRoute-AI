import React, { useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { BrandColors, Card3DShadow, Radii, Spacing } from '../../constants/theme';
import { api } from '../../services/api';
import { useNavigationState, VehicleCategory } from '../../context/NavigationContext';

export default function VehiclesScreen() {
  const { vehicle, setVehicle } = useNavigationState();
  const [vehicles, setVehicles] = useState<Array<{ id: number; category: string; label: string; is_default: boolean }>>([]);
  const [label, setLabel] = useState('');
  const [category, setCategory] = useState<VehicleCategory>('two_wheeler');

  const load = () => {
    api.getVehicles().then(setVehicles).catch(() => setVehicles([]));
  };

  useEffect(() => {
    load();
  }, []);

  const handleAdd = async () => {
    if (!label.trim()) return;
    try {
      await api.addVehicle(category, label.trim(), true);
      setVehicle(category);
      setLabel('');
      load();
    } catch (e: any) {
      Alert.alert('Sign In Required', e.message || 'Please sign in to save vehicles.');
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>My Vehicles</Text>
      <Text style={styles.sub}>Active: {vehicle.replace('_', ' ').toUpperCase()}</Text>

      <View style={styles.row}>
        {(['two_wheeler', 'car', 'heavy_vehicle'] as const).map((c) => (
          <TouchableOpacity
            key={c}
            style={[styles.pill, category === c && styles.pillActive]}
            onPress={() => {
              setCategory(c);
              setVehicle(c);
            }}
          >
            <Text style={[styles.pillText, category === c && styles.pillTextActive]}>
              {c.replace('_', ' ').toUpperCase()}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.addRow}>
        <TextInput
          style={styles.input}
          value={label}
          onChangeText={setLabel}
          placeholder="Vehicle name (e.g. Royal Enfield)"
          placeholderTextColor={BrandColors.textMuted}
        />
        <TouchableOpacity style={styles.addBtn} onPress={handleAdd}>
          <Text style={styles.addText}>Add</Text>
        </TouchableOpacity>
      </View>

      {vehicles.map((v) => (
        <View key={v.id} style={[styles.card, Card3DShadow]}>
          <View>
            <Text style={styles.vLabel}>{v.label}</Text>
            <Text style={styles.vCat}>{v.category.replace('_', ' ')}</Text>
          </View>
          <TouchableOpacity
            onPress={() => {
              setVehicle(v.category as VehicleCategory);
              api.setDefaultVehicle(v.id).then(load).catch(() => {});
            }}
          >
            <Text style={styles.selectLink}>{v.is_default ? 'DEFAULT' : 'SELECT'}</Text>
          </TouchableOpacity>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: BrandColors.midnightTeal },
  content: { padding: Spacing.lg, paddingTop: 56 },
  title: { fontSize: 26, fontWeight: '900', color: BrandColors.textLight },
  sub: { color: BrandColors.brightCyan, fontSize: 13, fontWeight: '700', marginTop: 4, marginBottom: Spacing.md },
  row: { flexDirection: 'row', gap: 8, marginBottom: Spacing.md },
  pill: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: Radii.pill,
    backgroundColor: BrandColors.surfaceCard,
    borderWidth: 1,
    borderColor: BrandColors.borderGlow,
    alignItems: 'center',
  },
  pillActive: { backgroundColor: BrandColors.electricLime, borderColor: BrandColors.electricLime },
  pillText: { fontSize: 10, fontWeight: '800', color: BrandColors.icyBlue },
  pillTextActive: { color: BrandColors.midnightTeal },
  addRow: { flexDirection: 'row', gap: 8, marginBottom: Spacing.lg },
  input: {
    flex: 1,
    backgroundColor: BrandColors.surfaceCard,
    color: BrandColors.textLight,
    borderRadius: Radii.md,
    padding: 12,
    borderWidth: 1,
    borderColor: BrandColors.borderGlow,
  },
  addBtn: { backgroundColor: BrandColors.electricLime, paddingHorizontal: 20, borderRadius: Radii.md, justifyContent: 'center' },
  addText: { color: BrandColors.midnightTeal, fontWeight: '900' },
  card: {
    backgroundColor: BrandColors.surfaceCard,
    padding: Spacing.md,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: BrandColors.borderGlow,
    marginBottom: Spacing.sm,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  vLabel: { color: BrandColors.textLight, fontWeight: '800', fontSize: 15 },
  vCat: { color: BrandColors.textMuted, fontSize: 12, textTransform: 'capitalize' },
  selectLink: { color: BrandColors.electricLime, fontSize: 11, fontWeight: '900' },
});
