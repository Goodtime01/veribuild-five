'use client';

import { useEffect, useRef, useState } from 'react';
import 'leaflet/dist/leaflet.css';
import { Search, Layers, Crosshair } from 'lucide-react';

interface SitePinMapProps {
  lat: number;
  lng: number;
  radiusMeters?: number;
  interactive?: boolean;
  onSelectLocation?: (lat: number, lng: number) => void;
}

export function SitePinMap({
  lat,
  lng,
  radiusMeters = 75,
  interactive = true,
  onSelectLocation,
}: SitePinMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<any>(null);
  const markerRef = useRef<any>(null);
  const circleRef = useRef<any>(null);
  const satLayerRef = useRef<any>(null);
  const streetLayerRef = useRef<any>(null);

  const [mapMode, setMapMode] = useState<'satellite' | 'street'>('satellite');
  const [searchQuery, setSearchQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchMsg, setSearchMsg] = useState('');

  useEffect(() => {
    let isMounted = true;

    async function initMap() {
      const container = containerRef.current;
      if (!container) return;

      if ((container as any)._leaflet_id) {
        delete (container as any)._leaflet_id;
      }

      const L = (await import('leaflet')).default;
      if (!isMounted || !containerRef.current) return;

      const map = L.map(containerRef.current).setView([lat, lng], 16);

      const satLayer = L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        { attribution: '© Esri Satellite' }
      );

      const labelsOverlay = L.tileLayer(
        'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
        { opacity: 0.35, attribution: '© OpenStreetMap' }
      );

      const streetLayer = L.tileLayer(
        'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
        { attribution: '© OpenStreetMap' }
      );

      const satGroup = L.layerGroup([satLayer, labelsOverlay]).addTo(map);

      const pinIcon = L.divIcon({
        className: 'veribuild-pin',
        html: `<div style="width:18px;height:18px;border-radius:9999px;background:#10b981;border:3px solid #ffffff;box-shadow:0 0 12px rgba(16,185,129,0.95);"></div>`,
        iconSize: [18, 18],
        iconAnchor: [9, 9],
      });

      const marker = L.marker([lat, lng], { icon: pinIcon }).addTo(map);
      const circle = L.circle([lat, lng], {
        radius: radiusMeters,
        color: '#10b981',
        fillColor: '#10b981',
        fillOpacity: 0.2,
        weight: 2,
      }).addTo(map);

      if (interactive && onSelectLocation) {
        map.on('click', (e: any) => {
          const newLat = Number(e.latlng.lat.toFixed(6));
          const newLng = Number(e.latlng.lng.toFixed(6));
          marker.setLatLng([newLat, newLng]);
          circle.setLatLng([newLat, newLng]);
          onSelectLocation(newLat, newLng);
        });
      }

      mapRef.current = map;
      markerRef.current = marker;
      circleRef.current = circle;
      satLayerRef.current = satGroup;
      streetLayerRef.current = streetLayer;
    }

    initMap();

    return () => {
      isMounted = false;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
      if (containerRef.current && (containerRef.current as any)._leaflet_id) {
        delete (containerRef.current as any)._leaflet_id;
      }
    };
  }, []);

  useEffect(() => {
    if (mapRef.current && markerRef.current && circleRef.current) {
      mapRef.current.setView([lat, lng], mapRef.current.getZoom());
      markerRef.current.setLatLng([lat, lng]);
      circleRef.current.setLatLng([lat, lng]);
    }
  }, [lat, lng]);

  function toggleLayer() {
    if (!mapRef.current || !satLayerRef.current || !streetLayerRef.current) return;
    if (mapMode === 'satellite') {
      mapRef.current.removeLayer(satLayerRef.current);
      streetLayerRef.current.addTo(mapRef.current);
      setMapMode('street');
    } else {
      mapRef.current.removeLayer(streetLayerRef.current);
      satLayerRef.current.addTo(mapRef.current);
      setMapMode('satellite');
    }
  }

  async function searchPlace() {
    if (!searchQuery.trim()) return;
    setSearching(true);
    setSearchMsg('');
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(
          searchQuery
        )}`
      );
      const results = await res.json();
      if (!results?.length) {
        setSearchMsg('Location not found. Try adding city name, e.g. "Lekki Phase 1 Lagos".');
        return;
      }
      const foundLat = Number(Number(results[0].lat).toFixed(6));
      const foundLng = Number(Number(results[0].lon).toFixed(6));
      if (mapRef.current) {
        mapRef.current.setView([foundLat, foundLng], 17);
      }
      onSelectLocation?.(foundLat, foundLng);
    } catch {
      setSearchMsg('Search failed. Check internet connection.');
    } finally {
      setSearching(false);
    }
  }

  function locateMe() {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition((pos) => {
      const myLat = Number(pos.coords.latitude.toFixed(6));
      const myLng = Number(pos.coords.longitude.toFixed(6));
      onSelectLocation?.(myLat, myLng);
    });
  }

  return (
    <div className="space-y-2">
      {interactive && (
        <div className="flex flex-wrap gap-2">
          <div className="flex flex-1 gap-2 min-w-[220px]">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  searchPlace();
                }
              }}
              placeholder="Search plot area (e.g. Ikota Lekki, Ewet Housing Uyo, Gwarinpa Abuja)"
              className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-100"
            />
            <button
              type="button"
              onClick={searchPlace}
              disabled={searching}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-800 px-3 py-2 text-xs font-medium text-white hover:bg-slate-700"
            >
              <Search className="h-3.5 w-3.5" />
              {searching ? 'Finding...' : 'Find'}
            </button>
          </div>

          <button
            type="button"
            onClick={locateMe}
            className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-600/60 px-3 py-2 text-xs font-medium text-emerald-400 hover:bg-emerald-950"
          >
            <Crosshair className="h-3.5 w-3.5" /> Use My GPS
          </button>

          <button
            type="button"
            onClick={toggleLayer}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800"
          >
            <Layers className="h-3.5 w-3.5" />
            {mapMode === 'satellite' ? 'Street View' : 'Satellite View'}
          </button>
        </div>
      )}

      {searchMsg && <p className="text-xs text-amber-400">{searchMsg}</p>}

      <div
        ref={containerRef}
        className="h-80 w-full rounded-xl border border-slate-700 overflow-hidden"
      />

      <p className="text-xs text-slate-400">
        {interactive
          ? `Click directly on your exact plot to drop the pin. The green circle shows your ${radiusMeters}m GPS geofence (${lat}, ${lng}).`
          : `Locked Building Plot (${radiusMeters}m GPS Geofence) • Lat: ${lat}, Lng: ${lng}`}
      </p>
    </div>
  );
}