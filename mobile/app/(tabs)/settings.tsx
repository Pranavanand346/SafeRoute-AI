import React from 'react';
import { ScrollView, StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';
import { BrandColors, Fonts, Typography } from '../../constants/theme';
import { useNavigationState } from '../../context/NavigationContext';

export default function HazardSettingsScreen() {
  const {
    voiceEnabled, setVoiceEnabled,
    helmetChimeEnabled, setHelmetChimeEnabled,
    hazardLeadMeters, setHazardLeadMeters,
  } = useNavigationState();

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.topRow}>
        <Text style={styles.brand}>SAFEROUTE</Text>
        <Text style={styles.tag}>ALERT SETTINGS</Text>
      </View>

      <View style={styles.row}>
        <Text style={styles.label}>VOICE GUIDANCE</Text>
        <Switch value={voiceEnabled} onValueChange={setVoiceEnabled} />
      </View>

      <View style={styles.row}>
        <Text style={styles.label}>HELMET VOICE CHIMES</Text>
        <Switch value={helmetChimeEnabled} onValueChange={setHelmetChimeEnabled} />
      </View>

      <Text style={styles.sec}>HAZARD LEAD DISTANCE</Text>
      <View style={styles.row3}>
        {[150, 300, 500].map((m) => (
          <TouchableOpacity key={m} style={[styles.tabBtn, hazardLeadMeters === m && styles.tabActive]} onPress={() => setHazardLeadMeters(m)}>
            <Text style={[styles.tabTxt, hazardLeadMeters === m && styles.tabTxtActive]}>{m} M</Text>
          </TouchableOpacity>
        ))}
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
  row: { padding: 16, borderBottomWidth: 1.5, borderColor: BrandColors.ink, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 56 },
  label: { fontFamily: Fonts.mono, fontSize: 12, color: BrandColors.ink },
  sec: { fontFamily: Fonts.mono, fontSize: 11, color: BrandColors.ink, padding: 16 },
  row3: { flexDirection: 'row', borderTopWidth: 1.5, borderBottomWidth: 1.5, borderColor: BrandColors.ink },
  tabBtn: { flex: 1, minHeight: 48, justifyContent: 'center', alignItems: 'center', borderRightWidth: 1.5, borderColor: BrandColors.ink },
  tabActive: { backgroundColor: BrandColors.primary },
  tabTxt: { fontFamily: Fonts.mono, fontSize: 12, color: BrandColors.ink, ...Typography.tabular },
  tabTxtActive: { color: BrandColors.ink },
});
