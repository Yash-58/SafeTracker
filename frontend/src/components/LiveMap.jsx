import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import { AlertTriangle, MapPin } from 'lucide-react';

const INDIA_DEFAULT_CENTER = [29.9457, 78.1642]; // Haridwar default

export default function LiveMap({ reports = [], heightClass = 'h-72' }) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const layerGroupRef = useRef(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    const map = L.map(containerRef.current).setView(INDIA_DEFAULT_CENTER, 12);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    layerGroupRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;
    group.clearLayers();

    const geoReports = reports.filter(
      (r) => r.coordinates && typeof r.coordinates.lat === 'number' && typeof r.coordinates.lng === 'number'
    );
    if (geoReports.length === 0) {
      map.setView(INDIA_DEFAULT_CENTER, 12);
      return;
    }

    const bounds = [];
    geoReports.forEach((report) => {
      const { lat, lng } = report.coordinates;
      bounds.push([lat, lng]);
      const personName = report.personId?.fullName || 'Registered Item';
      const marker = L.circleMarker([lat, lng], {
        radius: 9,
        color: report.status === 'ACTIVE' ? '#dc2626' : '#16a34a',
        fillColor: report.status === 'ACTIVE' ? '#ef4444' : '#22c55e',
        fillOpacity: 0.85,
        weight: 2,
      });
      marker.bindPopup(
        `<div style="font-size:12px;"><strong>${personName}</strong><br/>Status: ${report.status}<br/>${
          report.landmarkFallback ? `Landmark: ${report.landmarkFallback}` : ''
        }</div>`
      );
      marker.addTo(group);

      if (report.accuracyMeters > 0) {
        L.circle([lat, lng], {
          radius: Math.min(report.accuracyMeters, 1500),
          color: '#16a34a',
          fillColor: '#22c55e',
          fillOpacity: 0.12,
          weight: 1,
        }).addTo(group);
      }
    });

    if (bounds.length === 1) map.setView(bounds[0], 15);
    else if (bounds.length > 1) map.fitBounds(bounds, { padding: [32, 32], maxZoom: 16 });
  }, [reports]);

  return (
    <div className="rounded-2xl border border-emerald-100 bg-white overflow-hidden shadow-xs">
      <div className="flex items-center justify-between px-4 py-2.5 bg-emerald-50/70 border-b border-emerald-100">
        <div className="flex items-center gap-2 text-sm font-semibold text-[#0a1f13]">
          <MapPin className="w-4 h-4 text-[#16a34a]" />
          Live Location Map (OpenStreetMap)
        </div>
        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-800 bg-white border border-emerald-200 px-2.5 py-0.5 rounded-full">
          <AlertTriangle className="w-3 h-3 text-amber-500" />
          4h Auto-Expiry
        </span>
      </div>
      <div ref={containerRef} className={`w-full ${heightClass} z-0`} />
    </div>
  );
}
