import React, { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { WebView } from 'react-native-webview';

interface HazardItem {
  id?: number;
  latitude: number;
  longitude: number;
  category: string;
  severity?: string;
  verification_status?: string;
  status?: string;
  description?: string;
}

interface MapLibreViewProps {
  centerLat: number;
  centerLon: number;
  heading?: number | null;
  isNavigating?: boolean;
  northUp?: boolean;
  recenterTrigger?: number;
  routeGeoJson?: any;
  segmentsGeoJson?: any;
  trafficGeoJson?: any;
  hazards?: HazardItem[];
  onSelectHazard?: (hazard: HazardItem) => void;
}

export function MapLibreView({
  centerLat,
  centerLon,
  heading = 0,
  isNavigating = false,
  northUp = false,
  recenterTrigger = 0,
  routeGeoJson,
  segmentsGeoJson,
  trafficGeoJson,
  hazards = [],
  onSelectHazard,
}: MapLibreViewProps) {
  const webViewRef = useRef<WebView | null>(null);
  const initialHtmlRef = useRef<string | null>(null);

  const styleUrl =
    process.env.EXPO_PUBLIC_MAP_STYLE_URL ||
    'https://tiles.openfreemap.org/styles/liberty';

  if (!initialHtmlRef.current) {
    initialHtmlRef.current = `
<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <link href="https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.css" rel="stylesheet" />
  <script src="https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.js"></script>
  <style>
    body, html, #map { margin: 0; padding: 0; width: 100%; height: 100%; background: #ECE8DF; }
  </style>
</head>
<body>
  <div id="map"></div>
  <script>
    const map = new maplibregl.Map({
      container: 'map',
      style: '${styleUrl}',
      center: [${centerLon}, ${centerLat}],
      zoom: 14,
      pitch: 45,
      bearing: 0
    });

    const userEl = document.createElement('div');
    userEl.style.width = '18px';
    userEl.style.height = '18px';
    userEl.style.borderRadius = '50%';
    userEl.style.background = '#DFFF45';
    userEl.style.border = '3px solid #071E24';
    userEl.style.boxShadow = '0 0 12px rgba(223, 255, 69, 0.8)';

    const userMarker = new maplibregl.Marker({ element: userEl })
      .setLngLat([${centerLon}, ${centerLat}])
      .addTo(map);

    let hazardMarkers = [];
    let originMarker = null;
    let destMarker = null;
    let pendingPayload = null;
    let mapLoaded = false;
    let routeFitted = false;

    map.on('load', function() {
      mapLoaded = true;
      if (pendingPayload) {
        window.updateSafeRouteData(pendingPayload);
      }
    });

    window.updateSafeRouteData = function(payload) {
      pendingPayload = payload;
      if (!map || !mapLoaded) return;

      if (payload.route) {
        const routeFeature = { type: 'Feature', properties: {}, geometry: payload.route };
        const hasTraffic = !!(payload.traffic && payload.traffic.features);
        const baseColor = hasTraffic ? '#2F8FD8' : '#F05A14';
        if (map.getSource('route')) {
          map.getSource('route').setData(routeFeature);
          map.setPaintProperty('route-line', 'line-color', baseColor);
        } else {
          map.addSource('route', { type: 'geojson', data: routeFeature });
          map.addLayer({
            id: 'route-casing',
            type: 'line',
            source: 'route',
            layout: { 'line-cap': 'butt', 'line-join': 'miter' },
            paint: { 'line-color': '#14130F', 'line-width': 9 }
          });
          map.addLayer({
            id: 'route-line',
            type: 'line',
            source: 'route',
            layout: { 'line-cap': 'butt', 'line-join': 'miter' },
            paint: { 'line-color': baseColor, 'line-width': 5 }
          });
        }
        const coords = payload.route.coordinates || [];
        if (coords.length >= 2) {
          const first = coords[0];
          const last = coords[coords.length - 1];
          const gps = userMarker.getLngLat();
          const distFromGpsDeg = Math.hypot(first[0] - gps.lng, first[1] - gps.lat);
          console.log('[SafeRoute CoordTrace]', JSON.stringify({
            route_first_lon_lat: first,
            route_last_lon_lat: last,
            live_gps_lon_lat: [gps.lng, gps.lat],
          }));

          if (originMarker) { originMarker.remove(); originMarker = null; }
          if (destMarker) { destMarker.remove(); destMarker = null; }

          // Only show separate Origin pin when route start differs from live GPS (> ~30m)
          if (distFromGpsDeg > 0.0003) {
            originMarker = new maplibregl.Marker({ color: '#38BDF8' }).setLngLat(first).addTo(map);
          }
          destMarker = new maplibregl.Marker({ color: '#F97316' }).setLngLat(last).addTo(map);
          if (!routeFitted) {
            const bounds = coords.reduce(
              (b, c) => b.extend(c),
              new maplibregl.LngLatBounds(first, first)
            );
            map.fitBounds(bounds, { padding: 60, duration: 700 });
            routeFitted = true;
          }
        }
      }

      if (payload.traffic && payload.traffic.features && payload.traffic.features.length > 0) {
        if (map.getSource('traffic')) {
          map.getSource('traffic').setData(payload.traffic);
        } else {
          map.addSource('traffic', { type: 'geojson', data: payload.traffic });
          map.addLayer({
            id: 'traffic-line',
            type: 'line',
            source: 'traffic',
            layout: { 'line-cap': 'butt', 'line-join': 'miter' },
            paint: {
              'line-width': 6,
              'line-color': [
                'match', ['get', 'traffic_level'],
                'clear', '#2F8FD8',
                'slow', '#F5B000',
                'heavy', '#D92D20',
                '#2F8FD8'
              ]
            }
          });
        }
      }

      if (payload.segments && payload.segments.features) {
        if (map.getSource('segments')) {
          map.getSource('segments').setData(payload.segments);
        } else {
          map.addSource('segments', { type: 'geojson', data: payload.segments });
          map.addLayer({
            id: 'segments-risk',
            type: 'line',
            source: 'segments',
            paint: {
              'line-width': 7,
              'line-color': [
                'match', ['get', 'risk_level'],
                'HIGH', '#FF5964',
                'MEDIUM', '#F5B942',
                'LOW', '#48DDEB',
                '#94A3B8'
              ]
            }
          });
        }
      }

      hazardMarkers.forEach(m => m.remove());
      hazardMarkers = [];
      (payload.hazards || []).forEach(h => {
        const st = h.verification_status || h.status || 'pending';
        const color = st === 'verified' ? '#FF5964' : '#F5B942';
        const m = new maplibregl.Marker({ color })
          .setLngLat([h.longitude, h.latitude])
          .addTo(map);
        m.getElement().addEventListener('click', () => {
          if (window.ReactNativeWebView) {
            window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'hazard_tap', hazard: h }));
          }
        });
        hazardMarkers.push(m);
      });
    };

    window.updateCamera = function(cam) {
      userMarker.setLngLat([cam.lon, cam.lat]);
      map.easeTo({
        center: [cam.lon, cam.lat],
        zoom: cam.isNavigating ? 16.5 : 13.5,
        pitch: cam.isNavigating && !cam.northUp ? 60 : 0,
        bearing: cam.isNavigating && !cam.northUp ? (cam.heading || 0) : 0,
        duration: 600
      });
    };
  </script>
</body>
</html>`;
  }

  const pushData = () => {
    const payload = JSON.stringify({
      route: routeGeoJson || null,
      segments: segmentsGeoJson || null,
      traffic: trafficGeoJson || null,
      hazards,
    });
    webViewRef.current?.injectJavaScript(`window.updateSafeRouteData && window.updateSafeRouteData(${payload}); true;`);
  };

  useEffect(() => {
    pushData();
  }, [routeGeoJson, segmentsGeoJson, trafficGeoJson, hazards]);

  useEffect(() => {
    const cam = JSON.stringify({
      lat: centerLat,
      lon: centerLon,
      heading: heading || 0,
      isNavigating,
      northUp,
    });
    webViewRef.current?.injectJavaScript(`window.updateCamera && window.updateCamera(${cam}); true;`);
  }, [centerLat, centerLon, heading, isNavigating, northUp, recenterTrigger]);

  return (
    <View style={styles.container}>
      <WebView
        ref={webViewRef}
        source={{ html: initialHtmlRef.current }}
        style={styles.webview}
        javaScriptEnabled
        domStorageEnabled
        onLoadEnd={pushData}
        onMessage={(e) => {
          try {
            const msg = JSON.parse(e.nativeEvent.data);
            if (msg.type === 'hazard_tap' && onSelectHazard) {
              onSelectHazard(msg.hazard);
            }
          } catch {}
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, overflow: 'hidden' },
  webview: { flex: 1, backgroundColor: '#071E24' },
});
