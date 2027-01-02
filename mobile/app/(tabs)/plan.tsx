import React, { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import * as Location from 'expo-location';
import { useRouter } from 'expo-router';
import { BrandColors, Fonts, Typography } from '../../constants/theme';
import { api, setOfflineCache } from '../../services/api';
import { GeocodingResult, searchDestination } from '../../services/geocoding';
import { useNavigationState } from '../../context/NavigationContext';

// Lets a typed or pasted "latitude, longitude" be used as a place.
function parseCoordinates(text: string): GeocodingResult | null {
  const m = text.trim().match(/^(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)$/);
  if (!m) return null;
  const lat = Number(m[1]);
  const lon = Number(m[2]);
  if (Math.abs(lat) > 90 || Math.abs(lon) > 180) return null;
  return { label: `Pin ${lat}, ${lon}`, lat, lon } as GeocodingResult;
}

export default function PlanJourneyScreen() {
  const router = useRouter();
  const {
    vehicle, setVehicle, plannedRoutes, setPlannedRoutes,
    setTrafficContext,
    selectedRouteIndex, setSelectedRouteIndex, origin, setOrigin,
    destination, setDestination, setActiveJourneyId,
  } = useNavigationState();

  const [originQuery, setOriginQuery] = useState(origin?.label || '');
  const [originSuggestions, setOriginSuggestions] = useState<GeocodingResult[]>([]);
  const [destQuery, setDestQuery] = useState(destination?.label || '');
  const [destSuggestions, setDestSuggestions] = useState<GeocodingResult[]>([]);
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!originQuery.trim() || (origin && origin.label === originQuery)) { setOriginSuggestions([]); return; }
    const pin = parseCoordinates(originQuery);
    if (pin) { setOriginSuggestions([pin]); return; }
    const t = setTimeout(() => { searchDestination(originQuery).then(setOriginSuggestions).catch(() => setOriginSuggestions([])); }, 450);
    return () => clearTimeout(t);
  }, [originQuery, origin]);

  useEffect(() => {
    if (!destQuery.trim() || (destination && destination.label === destQuery)) { setDestSuggestions([]); return; }
    const pin = parseCoordinates(destQuery);
    if (pin) { setDestSuggestions([pin]); return; }
    const t = setTimeout(() => { searchDestination(destQuery).then(setDestSuggestions).catch(() => setDestSuggestions([])); }, 450);
    return () => clearTimeout(t);
  }, [destQuery, destination]);

  const useCurrentLocation = async () => {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') { setNote('Location permission denied.'); return; }
    try {
      const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const o = { label: 'Current GPS Location', lat: loc.coords.latitude, lon: loc.coords.longitude };
      setOrigin(o); setOriginQuery(o.label); setOriginSuggestions([]);
    } catch { setNote('Unable to get current GPS position.'); }
  };

  const handlePlan = async () => {
    if (!origin || !destination) { setNote('Select both Origin and Destination.'); return; }
    setLoading(true); setNote('');
    try {
      const res = await api.planRoutes({
        origin_lat: origin.lat, origin_lon: origin.lon,
        dest_lat: destination.lat, dest_lon: destination.lon,
        vehicle_category: vehicle,
      });
      setPlannedRoutes(res.routes || []);
      setTrafficContext(res.traffic_context || null);
      setSelectedRouteIndex(res.recommended_route_index ?? 0);
      setNote(res.note || '');
      await setOfflineCache('last_routes', res.routes || []);
    } catch (e: any) { setNote(e.message || 'Route planning failed.'); }
    finally { setLoading(false); }
  };

  const handleStartNavigation = async (routeIdx: number) => {
    setSelectedRouteIndex(routeIdx);
    const r = plannedRoutes[routeIdx];
    if (origin && destination) {
      api.startJourney({
        origin_lat: origin.lat, origin_lon: origin.lon,
        dest_lat: destination.lat, dest_lon: destination.lon,
        selected_route_summary: { distance_km: r?.distance_km, duration_min: r?.duration_min, max_segment_risk: r?.max_segment_risk },
      }).then((res) => setActiveJourneyId(res.journey_id)).catch(() => {});
    }
    router.push('/navigate');
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.topRow}>
        <Text style={styles.brand}>SAFEROUTE</Text>
        <Text style={styles.tag}>PLAN JOURNEY</Text>
      </View>

      <View style={styles.vehRow}>
        {(['two_wheeler', 'car', 'heavy_vehicle'] as const).map((v) => (
          <TouchableOpacity
            key={v}
            style={[styles.vehBtn, vehicle === v && styles.vehActive]}
            onPress={() => setVehicle(v)}
          >
            <Text style={[styles.vehTxt, vehicle === v && styles.vehTxtActive]}>
              {v.replace('_', ' ').toUpperCase()}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.fieldHeader}>
        <Text style={styles.label}>01 / ORIGIN</Text>
        <TouchableOpacity onPress={useCurrentLocation}>
          <Text style={styles.gpsLink}>USE GPS</Text>
        </TouchableOpacity>
      </View>
      <TextInput
        style={styles.input}
        value={originQuery}
        onChangeText={(t) => { setOriginQuery(t); setOrigin(null); }}
        placeholder="Search origin..."
        placeholderTextColor="#52606A"
      />
      {originSuggestions.map((s, i) => (
        <TouchableOpacity key={`o-${i}`} style={styles.sugg} onPress={() => { setOrigin(s); setOriginQuery(s.label); setOriginSuggestions([]); }}>
          <Text style={styles.suggTxt}>{s.label}</Text>
        </TouchableOpacity>
      ))}

      <View style={styles.fieldHeader}>
        <Text style={styles.label}>02 / DESTINATION</Text>
      </View>
      <TextInput
        style={styles.input}
        value={destQuery}
        onChangeText={(t) => { setDestQuery(t); setDestination(null); }}
        placeholder="Search destination..."
        placeholderTextColor="#52606A"
      />
      {destSuggestions.map((s, i) => (
        <TouchableOpacity key={`d-${i}`} style={styles.sugg} onPress={() => { setDestination(s); setDestQuery(s.label); setDestSuggestions([]); }}>
          <Text style={styles.suggTxt}>{s.label}</Text>
        </TouchableOpacity>
      ))}

      <TouchableOpacity style={styles.planBtn} onPress={handlePlan} disabled={loading}>
        {loading ? <ActivityIndicator color={BrandColors.ink} /> : <Text style={styles.planTxt}>COMPARE ROUTES →</Text>}
      </TouchableOpacity>

      {note ? <Text style={styles.note}>{note}</Text> : null}

      {plannedRoutes.map((r, idx) => (
        <View key={r.route_index} style={styles.routeRow}>
          <View style={styles.routeTop}>
            <Text style={styles.routeMetrics}>{r.distance_km} KM / {r.duration_min} MIN</Text>
            <Text style={styles.riskTag}>{r.max_segment_risk || 'UNKNOWN'}</Text>
          </View>
          <Text style={styles.routeSub}>
            MATCHED: {r.matched_segment_count ?? 0} SEGMENTS / {(r.coverage_status || 'partial').toUpperCase()}
          </Text>
          <TouchableOpacity style={styles.startBtn} onPress={() => handleStartNavigation(idx)}>
            <Text style={styles.startTxt}>START NAVIGATION →</Text>
          </TouchableOpacity>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: BrandColors.background },
  content: { paddingTop: 42, paddingBottom: 24 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 10, borderBottomWidth: 1.5, borderColor: BrandColors.ink },
  brand: { fontFamily: Fonts.display, fontSize: 18, color: BrandColors.ink },
  tag: { fontFamily: Fonts.mono, fontSize: 11, color: BrandColors.ink },
  vehRow: { flexDirection: 'row', borderBottomWidth: 1.5, borderColor: BrandColors.ink },
  vehBtn: { flex: 1, minHeight: 48, justifyContent: 'center', alignItems: 'center', borderRightWidth: 1.5, borderColor: BrandColors.ink },
  vehActive: { backgroundColor: BrandColors.ink },
  vehTxt: { fontFamily: Fonts.mono, fontSize: 10, color: BrandColors.ink },
  vehTxtActive: { color: BrandColors.background },
  fieldHeader: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: 12, paddingBottom: 6 },
  label: { fontFamily: Fonts.mono, fontSize: 11, color: BrandColors.ink },
  gpsLink: { fontFamily: Fonts.mono, fontSize: 11, color: BrandColors.primary },
  input: { minHeight: 48, borderTopWidth: 1.5, borderBottomWidth: 1.5, borderColor: BrandColors.ink, paddingHorizontal: 16, fontFamily: Fonts.body, fontSize: 14, color: BrandColors.ink },
  sugg: { paddingHorizontal: 16, paddingVertical: 10, borderBottomWidth: 1.5, borderColor: BrandColors.ink, backgroundColor: BrandColors.accent },
  suggTxt: { fontFamily: Fonts.bodyBold, fontSize: 13, color: BrandColors.ink },
  planBtn: { minHeight: 54, backgroundColor: BrandColors.primary, justifyContent: 'center', alignItems: 'center', marginTop: 16, borderTopWidth: 1.5, borderBottomWidth: 1.5, borderColor: BrandColors.ink },
  planTxt: { fontFamily: Fonts.display, fontSize: 20, color: BrandColors.ink },
  note: { fontFamily: Fonts.mono, fontSize: 11, color: BrandColors.ink, padding: 16 },
  routeRow: { borderBottomWidth: 1.5, borderColor: BrandColors.ink, padding: 16 },
  routeTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  routeMetrics: { fontFamily: Fonts.display, fontSize: 22, color: BrandColors.ink, ...Typography.tabular },
  riskTag: { fontFamily: Fonts.mono, fontSize: 11, color: BrandColors.primary },
  routeSub: { fontFamily: Fonts.mono, fontSize: 11, color: BrandColors.ink, marginTop: 4 },
  startBtn: { minHeight: 48, backgroundColor: BrandColors.accent, justifyContent: 'center', alignItems: 'center', marginTop: 12, borderWidth: 1.5, borderColor: BrandColors.ink },
  startTxt: { fontFamily: Fonts.display, fontSize: 18, color: BrandColors.ink },
});
