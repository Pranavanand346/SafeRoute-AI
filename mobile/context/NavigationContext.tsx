import React, { createContext, useContext, useState } from 'react';

export type VehicleCategory = 'two_wheeler' | 'car' | 'heavy_vehicle';

interface NavigationState {
  vehicle: VehicleCategory;
  setVehicle: (v: VehicleCategory) => void;
  voiceEnabled: boolean;
  setVoiceEnabled: (v: boolean) => void;
  helmetChimeEnabled: boolean;
  setHelmetChimeEnabled: (v: boolean) => void;
  hazardLeadMeters: number;
  setHazardLeadMeters: (m: number) => void;
  plannedRoutes: any[];
  setPlannedRoutes: (r: any[]) => void;
  trafficContext: any;
  setTrafficContext: (t: any) => void;
  selectedRouteIndex: number;
  setSelectedRouteIndex: (idx: number) => void;
  origin: { label: string; lat: number; lon: number } | null;
  setOrigin: (o: { label: string; lat: number; lon: number } | null) => void;
  destination: { label: string; lat: number; lon: number } | null;
  setDestination: (d: { label: string; lat: number; lon: number } | null) => void;
  activeJourneyId: number | null;
  setActiveJourneyId: (id: number | null) => void;
}

const NavigationContext = createContext<NavigationState | null>(null);

export function NavigationProvider({ children }: { children: React.ReactNode }) {
  const [vehicle, setVehicle] = useState<VehicleCategory>('two_wheeler');
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [helmetChimeEnabled, setHelmetChimeEnabled] = useState(true);
  const [hazardLeadMeters, setHazardLeadMeters] = useState(300);
  const [plannedRoutes, setPlannedRoutes] = useState<any[]>([]);
  const [trafficContext, setTrafficContext] = useState<any>(null);
  const [selectedRouteIndex, setSelectedRouteIndex] = useState(0);
  const [origin, setOrigin] = useState<{ label: string; lat: number; lon: number } | null>(null);
  const [destination, setDestination] = useState<{ label: string; lat: number; lon: number } | null>(null);
  const [activeJourneyId, setActiveJourneyId] = useState<number | null>(null);

  return (
    <NavigationContext.Provider
      value={{
        vehicle,
        setVehicle,
        voiceEnabled,
        setVoiceEnabled,
        helmetChimeEnabled,
        setHelmetChimeEnabled,
        hazardLeadMeters,
        setHazardLeadMeters,
        plannedRoutes,
        setPlannedRoutes,
        trafficContext,
        setTrafficContext,
        selectedRouteIndex,
        setSelectedRouteIndex,
        origin,
        setOrigin,
        destination,
        setDestination,
        activeJourneyId,
        setActiveJourneyId,
      }}
    >
      {children}
    </NavigationContext.Provider>
  );
}

export function useNavigationState() {
  const ctx = useContext(NavigationContext);
  if (!ctx) throw new Error('useNavigationState must be used inside NavigationProvider');
  return ctx;
}
