import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import { AlertTriangle, MapPin } from 'lucide-react';

const INDIA_DEFAULT_CENTER = [20.5937, 78.9629];

export default function LiveMap({
  reports = [],
  selectedReportId = null,
  heightClass = 'h-72',
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const layerGroupRef = useRef(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    const map = L.map(containerRef.current).setView(INDIA_DEFAULT_CENTER, 5);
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
      (r) =>
        r.coordinates &&
        typeof r.coordinates.lat === 'number' &&
        typeof r.coordinates.lng === 'number'
    );

    if (geoReports.length === 0) {
      map.setView(INDIA_DEFAULT_CENTER, 5);
      return;
    }

    const bounds = [];
    let focusedMarker = null;
    let focusedCoords = null;

    geoReports.forEach((report) => {
      const { lat, lng } = report.coordinates;
      bounds.push([lat, lng]);
      const isSelected = selectedReportId && String(report._id) === String(selectedReportId);
      const personName = report.personId?.fullName || 'Protected Person';
      const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;

      const marker = L.circleMarker([lat, lng], {
        radius: isSelected ? 12 : 9,
        color: report.status === 'ACTIVE' ? '#dc2626' : '#19A819',
        fillColor: report.status === 'ACTIVE' ? '#ef4444' : '#28C728',
        fillOpacity: 0.9,
        weight: isSelected ? 3 : 2,
      });

      marker.bindPopup(
        `<div style="font-size:12px;line-height:1.45">
          <strong>${personName}</strong><br/>
          <span>Status: ${report.status}</span><br/>
          <span>Time: ${new Date(report.createdAt).toLocaleString()}</span><br/>
          ${report.landmarkFallback ? `<span>Landmark: ${report.landmarkFallback}</span><br/>` : ''}
          <a href="${directionsUrl}" target="_blank" rel="noopener noreferrer" style="color:#19A819;font-weight:700;text-decoration:underline;display:inline-block;margin-top:4px;">
            Navigate to this point →
          </a>
        </div>`
      );
      marker.addTo(group);

      if (isSelected) {
        focusedMarker = marker;
        focusedCoords = [lat, lng];
      }

      if (report.accuracyMeters > 0) {
        L.circle([lat, lng], {
          radius: Math.min(report.accuracyMeters, 1500),
          color: '#19A819',
          fillColor: '#28C728',
          fillOpacity: 0.12,
          weight: 1,
        }).addTo(group);
      }
    });

    if (focusedCoords) {
      map.setView(focusedCoords, 17);
      if (focusedMarker) focusedMarker.openPopup();
    } else if (bounds.length === 1) {
      map.setView(bounds[0], 16);
    } else if (bounds.length > 1) {
      map.fitBounds(bounds, { padding: [32, 32], maxZoom: 16 });
    }
  }, [reports, selectedReportId]);

  return (
    <div className="rounded-2xl border border-[#D5F5D5] bg-white overflow-hidden shadow-xs">
      <div className="flex items-center justify-between px-4 py-2.5 bg-[#EAFCEA] border-b border-[#D5F5D5]">
        <div className="flex items-center gap-2 text-sm font-semibold text-[#091809]">
          <MapPin className="w-4 h-4 text-[#19A819]" />
          Live Location Map (OpenStreetMap)
        </div>
        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#138A13] bg-white border border-[#BEEFBE] px-2.5 py-0.5 rounded-full">
          <AlertTriangle className="w-3 h-3 text-amber-500" />
          4h Auto-Expiry
        </span>
      </div>
      <div ref={containerRef} className={`w-full ${heightClass} z-0`} />
    </div>
  );
}
