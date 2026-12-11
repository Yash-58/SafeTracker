import React from 'react';

const STATUS_MAP = {
  SAFE: { label: 'Active', classes: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  MISSING: { label: 'Missing', classes: 'bg-red-50 text-red-700 border-red-200 animate-pulse' },
  FOUND_PENDING_HANDOVER: { label: 'Location Shared', classes: 'bg-emerald-100 text-emerald-800 border-emerald-300' },
  OPEN: { label: 'Open Case', classes: 'bg-red-50 text-red-700 border-red-200' },
  ACTIVE: { label: 'Active Alert', classes: 'bg-amber-50 text-amber-800 border-amber-300' },
  RESOLVED: { label: 'Resolved', classes: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  FALSE_ALERT: { label: 'False Alert', classes: 'bg-slate-100 text-slate-600 border-slate-300' },
};

export default function StatusBadge({ status }) {
  const config = STATUS_MAP[status] || {
    label: status || 'Active',
    classes: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  };
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${config.classes}`}>
      {config.label}
    </span>
  );
}
