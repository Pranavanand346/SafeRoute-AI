import React, { useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { BrandColors, Fonts } from '../../constants/theme';
import { api } from '../../services/api';
import { useNavigationState, VehicleCategory } from '../../context/NavigationContext';

export default function VehiclesScreen() {
  const { vehicle, setVehicle } = useNavigationState();
  const [vehicles, setVehicles] = useState<Array<{ id: number; category: string; label: string; is_default: boolean }>>([]);
  const [label, setLabel] = useState('');
  const [category, setCategory] = useState<VehicleCategory>('two_wheeler');

  const load = () => { api.getVehicles().then(setVehicles).catch(() => setVehicles([])); };
  useEffect(() => { load(); }, []);

  const handleAdd = async () => {
    if (!label.trim()) return;
    try {
      await api.addVehicle(category, label.trim(), true);
      setVehicle(category); setLabel(''); load();
    } catch (e: any) { Alert.alert('Sign In Required', e.message || 'Sign in to save vehicles.'); }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.topRow}>
        <Text style={styles.brand}>SAFEROUTE</Text>
        <Text style={styles.tag}>VEHICLES</Text>
      </View>

      <View style={styles.vehRow}>
        {(['two_wheeler', 'car', 'heavy_vehicle'] as const).map((c) => (
          <TouchableOpacity
            key={c}
            style={[styles.vehBtn, category === c && styles.vehActive]}
            onPress={() => { setCategory(c); setVehicle(c); }}
          >
            <Text style={[styles.vehTxt, category === c && styles.vehTxtActive]}>{c.replace('_', ' ').toUpperCase()}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.addRow}>
        <TextInput style={styles.input} value={label} onChangeText={setLabel} placeholder="Vehicle name..." placeholderTextColor="#52606A" />
        <TouchableOpacity style={styles.addBtn} onPress={handleAdd}>
          <Text style={styles.addTxt}>ADD</Text>
        </TouchableOpacity>
      </View>

      {vehicles.map((v) => (
        <View key={v.id} style={styles.row}>
          <View>
            <Text style={styles.vLabel}>{v.label}</Text>
            <Text style={styles.tag}>{v.category.replace('_', ' ').toUpperCase()}</Text>
          </View>
          <TouchableOpacity onPress={() => { setVehicle(v.category as VehicleCategory); api.setDefaultVehicle(v.id).then(load).catch(() => {}); }}>
            <Text style={styles.selectTxt}>{v.is_default ? 'DEFAULT' : 'SELECT'}</Text>
          </TouchableOpacity>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: BrandColors.background },
  content: { paddingTop: 42 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 10, borderBottomWidth: 1.5, borderColor: BrandColors.ink },
  brand: { fontFamily: Fonts.display, fontSize: 18, color: BrandColors.ink },
  tag: { fontFamily: Fonts.mono, fontSize: 11, color: BrandColors.ink },
  vehRow: { flexDirection: 'row', borderBottomWidth: 1.5, borderColor: BrandColors.ink },
  vehBtn: { flex: 1, minHeight: 48, justifyContent: 'center', alignItems: 'center', borderRightWidth: 1.5, borderColor: BrandColors.ink },
  vehActive: { backgroundColor: BrandColors.ink },
  vehTxt: { fontFamily: Fonts.mono, fontSize: 10, color: BrandColors.ink },
  vehTxtActive: { color: BrandColors.background },
  addRow: { flexDirection: 'row', borderBottomWidth: 1.5, borderColor: BrandColors.ink },
  input: { flex: 1, minHeight: 48, paddingHorizontal: 16, fontFamily: Fonts.body, fontSize: 14, color: BrandColors.ink },
  addBtn: { minHeight: 48, paddingHorizontal: 22, backgroundColor: BrandColors.primary, justifyContent: 'center', borderLeftWidth: 1.5, borderColor: BrandColors.ink },
  addTxt: { fontFamily: Fonts.display, fontSize: 18, color: BrandColors.ink },
  row: { padding: 16, borderBottomWidth: 1.5, borderColor: BrandColors.ink, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  vLabel: { fontFamily: Fonts.bodyBold, fontSize: 15, color: BrandColors.ink },
  selectTxt: { fontFamily: Fonts.mono, fontSize: 11, color: BrandColors.primary },
});
