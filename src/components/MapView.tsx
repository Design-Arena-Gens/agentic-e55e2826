"use client";
import { useEffect, useRef } from 'react';

type DriverLocation = {
  driverId: string;
  lat: number;
  lng: number;
  timestamp: number;
};

declare global {
  interface Window {
    L: any;
  }
}

export default function MapView({ locations }: { locations: DriverLocation[] }) {
  const mapRef = useRef<any>(null);
  const markersRef = useRef<Record<string, any>>({});
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const ensureLeaflet = async () => {
      if (typeof window === 'undefined') return;
      if (window.L) return;
      // Inject Leaflet CSS
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
      document.head.appendChild(link);
      // Inject Leaflet JS
      await new Promise<void>((resolve) => {
        const script = document.createElement('script');
        script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
        script.async = true;
        script.onload = () => resolve();
        document.body.appendChild(script);
      });
    };
    ensureLeaflet().then(() => {
      if (!containerRef.current) return;
      if (!mapRef.current) {
        mapRef.current = window.L.map(containerRef.current).setView([20.5937, 78.9629], 5); // India view
        window.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          maxZoom: 19,
          attribution: '&copy; OpenStreetMap contributors'
        }).addTo(mapRef.current);
      }
      // Update markers
      locations.forEach((loc) => {
        if (!markersRef.current[loc.driverId]) {
          markersRef.current[loc.driverId] = window.L
            .marker([loc.lat, loc.lng])
            .addTo(mapRef.current)
            .bindPopup(`Driver ${loc.driverId}`);
        } else {
          markersRef.current[loc.driverId].setLatLng([loc.lat, loc.lng]);
        }
      });
    });
  }, [locations]);

  return (
    <div
      ref={containerRef}
      style={{ width: '100%', height: 360, borderRadius: 12, overflow: 'hidden' }}
      className="card"
    />
  );
}
