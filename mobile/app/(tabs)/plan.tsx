import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import * as Location from 'expo-location';
import { useRouter } from 'expo-router';
import { BrandColors, Card3DShadow, Radii, Spacing } from '../../constants/theme';
import { api, setOfflineCache } from '../../services/api';
import { GeocodingResult, searchDestination } from '../../services/geocoding';
import { useNavigationState } from '../../context/NavigationContext';
import { RiskBadge } from '../../components/RiskBadge';

export default function PlanJourneyScreen() {
  const router = useRouter();
  const {
    vehicle,
    setVehicle,
    plannedRoutes,
    setPlannedRoutes,
    selectedRouteIndex,
    setSelectedRouteIndex,
    origin,
    setOrigin,
    destination,
    setDestination,
    setActiveJourneyId,
  } = useNavigationState();

  const [originQuery, setOriginQuery] = useState(origin?.label || '');
  const [originSuggestions, setOriginSuggestions] = useState<GeocodingResult[]>([]);
  const [destQuery, setDestQuery] = useState(destination?.label || '');
  const [destSuggestions, setDestSuggestions] = useState<GeocodingResult[]>([]);
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!originQuery.trim() || (origin && origin.label === originQuery)) {
      setOriginSuggestions([]);
      return;
    }
    const t = setTimeout(() => {
      searchDestination(originQuery).then(setOriginSuggestions).catch(() => setOriginSuggestions([]));
    }, 450);
    return () => clearTimeout(t);
  }, [originQuery, origin]);

  useEffect(() => {
    if (!destQuery.trim() || (destination && destination.label === destQuery)) {
      setDestSuggestions([]);
      return;
    }
    const t = setTimeout(() => {
      searchDestination(destQuery).then(setDestSuggestions).catch(() => setDestSuggestions([]));
    }, 450);
    return () => clearTimeout(t);
  }, [destQuery, destination]);

  const useCurrentLocation = async () => {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') {
      setNote('Location permission denied.');
      return;
    }
    try {
      const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const o = { label: 'Current GPS Location', lat: loc.coords.latitude, lon: loc.coords.longitude };
      setOrigin(o);
      setOriginQuery(o.label);
      setOriginSuggestions([]);
    } catch {
      setNote('Unable to get current GPS position.');
    }
  };

  const handlePlan = async () => {
    if (!origin || !destination) {
      setNote('Please select both Origin and Destination.');
      return;
    }
    setLoading(true);
    setNote('');
    try {
      const res = await api.planRoutes({
        origin_lat: origin.lat,
        origin_lon: origin.lon,
        dest_lat: destination.lat,
        dest_lon: destination.lon,
        vehicle_category: vehicle,
      });
      setPlannedRoutes(res.routes || []);
      setSelectedRouteIndex(res.recommended_route_index ?? 0);
      setNote(res.note || '');
      await setOfflineCache('last_routes', res.routes || []);
    } catch (e: any) {
      setNote(e.message || 'Route planning failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleStartNavigation = async (routeIdx: number) => {
    setSelectedRouteIndex(routeIdx);
    const r = plannedRoutes[routeIdx];
    if (origin && destination) {
      api
        .startJourney({
          origin_lat: origin.lat,
          origin_lon: origin.lon,
          dest_lat: destination.lat,
          dest_lon: destination.lon,
          selected_route_summary: {
            distance_km: r?.distance_km,
            duration_min: r?.duration_min,
            max_segment_risk: r?.max_segment_risk,
          },
        })
        .then((res) => setActiveJourneyId(res.journey_id))
        .catch(() => {});
    }
    router.push('/navigate');
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Plan Journey</Text>

      <View style={styles.vehicleRow}>
        {(['two_wheeler', 'car', 'heavy_vehicle'] as const).map((v) => (
          <TouchableOpacity
            key={v}
            style={[styles.vPill, vehicle === v && styles.vPillActive]}
            onPress={() => setVehicle(v)}
          >
            <Text style={[styles.vText, vehicle === v && styles.vTextActive]}>
              {v.replace('_', ' ').toUpperCase()}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.rowBetween}>
        <Text style={styles.label}>ORIGIN</Text>
        <TouchableOpacity onPress={useCurrentLocation}>
          <Text style={styles.gpsLink}>Use Current Location</Text>
        </TouchableOpacity>
      </View>
      <TextInput
        style={styles.input}
        value={originQuery}
        onChangeText={(t) => {
          setOriginQuery(t);
          setOrigin(null);
        }}
        placeholder="Search origin (e.g. Chengalpattu)..."
        placeholderTextColor={BrandColors.textMuted}
      />
      {originSuggestions.map((s, i) => (
        <TouchableOpacity
          key={`o-${i}`}
          style={styles.sugg}
          onPress={() => {
            setOrigin(s);
            setOriginQuery(s.label);
            setOriginSuggestions([]);
          }}
        >
          <Text style={styles.suggText}>{s.label}</Text>
        </TouchableOpacity>
      ))}

      <Text style={styles.label}>DESTINATION</Text>
      <TextInput
        style={styles.input}
        value={destQuery}
        onChangeText={(t) => {
          setDestQuery(t);
          setDestination(null);
        }}
        placeholder="Search destination (e.g. Tambaram)..."
        placeholderTextColor={BrandColors.textMuted}
      />
      {destSuggestions.map((s, i) => (
        <TouchableOpacity
          key={`d-${i}`}
          style={styles.sugg}
          onPress={() => {
            setDestination(s);
            setDestQuery(s.label);
            setDestSuggestions([]);
          }}
        >
          <Text style={styles.suggText}>{s.label}</Text>
        </TouchableOpacity>
      ))}

      <TouchableOpacity style={[styles.planBtn, Card3DShadow]} onPress={handlePlan} disabled={loading}>
        {loading ? (
          <ActivityIndicator color={BrandColors.midnightTeal} />
        ) : (
          <Text style={styles.planText}>Compare SafeRoute Options</Text>
        )}
      </TouchableOpacity>

      {note ? <Text style={styles.note}>{note}</Text> : null}

      {plannedRoutes.map((r, idx) => (
        <View
          key={r.route_index}
          style={[styles.routeCard, Card3DShadow, selectedRouteIndex === idx && styles.routeCardActive]}
        >
          <View style={styles.rowBetween}>
            <Text style={styles.routeMetrics}>
              {r.distance_km} km • {r.duration_min} min
            </Text>
            <RiskBadge level={r.max_segment_risk || 'UNKNOWN'} />
          </View>
          <Text style={styles.routeSub}>
            Matched: {r.matched_segment_count ?? 0} segments • Hazards: {r.matched_hazards?.length ?? 0} • Coverage: {(r.coverage_status || 'partial').toUpperCase()}
          </Text>
          <TouchableOpacity style={styles.startBtn} onPress={() => handleStartNavigation(idx)}>
            <Text style={styles.startText}>START NAVIGATION</Text>
          </TouchableOpacity>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: BrandColors.midnightTeal },
  content: { padding: Spacing.lg, paddingTop: 56 },
  title: { fontSize: 26, fontWeight: '900', color: BrandColors.textLight, marginBottom: Spacing.md },
  vehicleRow: { flexDirection: 'row', gap: 8, marginBottom: Spacing.md },
  vPill: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: Radii.pill,
    backgroundColor: BrandColors.surfaceCard,
    borderWidth: 1,
    borderColor: BrandColors.borderGlow,
    alignItems: 'center',
  },
  vPillActive: { backgroundColor: BrandColors.electricLime, borderColor: BrandColors.electricLime },
  vText: { fontSize: 10, fontWeight: '800', color: BrandColors.icyBlue },
  vTextActive: { color: BrandColors.midnightTeal },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 },
  label: { fontSize: 11, fontWeight: '800', color: BrandColors.icyBlue, letterSpacing: 1 },
  gpsLink: { fontSize: 12, fontWeight: '700', color: BrandColors.brightCyan },
  input: {
    backgroundColor: BrandColors.surfaceCard,
    color: BrandColors.textLight,
    borderRadius: Radii.md,
    padding: 12,
    borderWidth: 1,
    borderColor: BrandColors.borderGlow,
    marginTop: 6,
    marginBottom: 6,
  },
  sugg: { paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: BrandColors.borderGlow },
  suggText: { color: BrandColors.brightCyan, fontSize: 13 },
  planBtn: {
    backgroundColor: BrandColors.electricLime,
    padding: 14,
    borderRadius: Radii.pill,
    alignItems: 'center',
    marginTop: Spacing.md,
  },
  planText: { color: BrandColors.midnightTeal, fontWeight: '900', fontSize: 15 },
  note: { color: BrandColors.textMuted, fontSize: 12, marginTop: 10 },
  routeCard: {
    backgroundColor: BrandColors.surfaceCard,
    padding: Spacing.md,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: BrandColors.borderGlow,
    marginTop: Spacing.md,
  },
  routeCardActive: { borderColor: BrandColors.electricLime },
  routeMetrics: { fontSize: 17, fontWeight: '900', color: BrandColors.textLight },
  routeSub: { fontSize: 12, color: BrandColors.textMuted, marginTop: 6 },
  startBtn: {
    backgroundColor: BrandColors.electricLime,
    padding: 12,
    borderRadius: Radii.pill,
    alignItems: 'center',
    marginTop: 12,
  },
  startText: { color: BrandColors.midnightTeal, fontWeight: '900', fontSize: 14 },
});
