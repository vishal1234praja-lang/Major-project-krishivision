import { useEffect, useState } from 'react';
import { ArrowLeft, Download, Search, Trash2 } from 'lucide-react';
import { authFetch } from '../lib/firebase';
import type { DetectionRecord } from '../types/krishi';
import { downloadDetectionPdfReport } from '../utils/pdfReport';

interface HistoryAndReportsProps {
  farmerName: string;
  initialSelected?: DetectionRecord | null;
  onClearInitialSelected?: () => void;
}

export function HistoryAndReports({
  farmerName,
  initialSelected,
  onClearInitialSelected,
}: HistoryAndReportsProps) {
  const [detections, setDetections] = useState<DetectionRecord[]>([]);
  const [selected, setSelected] = useState<DetectionRecord | null>(
    initialSelected ?? null,
  );
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'healthy' | 'diseased'>(
    'all',
  );
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (initialSelected) {
      setSelected(initialSelected);
    }
  }, [initialSelected]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    authFetch('/api/detections')
      .then((r) => (r.ok ? r.json() : { detections: [] }))
      .then((d) => {
        if (active) setDetections(d.detections ?? []);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleDelete = async (id: number) => {
    const res = await authFetch(`/api/detections/${id}`, { method: 'DELETE' });
    if (res.ok) {
      setDetections((prev) => prev.filter((item) => item.id !== id));
      if (selected?.id === id) {
        setSelected(null);
        onClearInitialSelected?.();
      }
    }
  };

  const filtered = detections.filter((item) => {
    if (statusFilter === 'healthy' && !item.isHealthy) return false;
    if (statusFilter === 'diseased' && item.isHealthy) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        item.cropName.toLowerCase().includes(q) ||
        item.predictedDisease.toLowerCase().includes(q) ||
        item.visibleSymptoms.toLowerCase().includes(q)
      );
    }
    return true;
  });

  if (selected) {
    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => {
              setSelected(null);
              onClearInitialSelected?.();
            }}
            className="inline-flex items-center gap-2 text-sm font-medium text-[#4F6358] hover:text-[#14221B] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Detection History
          </button>

          <button
            type="button"
            onClick={() => downloadDetectionPdfReport(selected, farmerName)}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#165B3A] rounded-lg hover:bg-[#11482E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Download PDF Report
          </button>
        </div>

        <div className="bg-white border border-[#DCE4DD] rounded-xl overflow-hidden">
          <div className="p-6 border-b border-[#DCE4DD] flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <p className="text-xs font-mono text-[#4F6358] tabular-nums">
                Report #KV-{selected.id} ·{' '}
                {new Date(selected.createdAt).toLocaleString()}
              </p>
              <h1 className="font-display text-2xl font-bold text-[#14221B] mt-1">
                {selected.cropName} — {selected.predictedDisease}
              </h1>
              <p className="text-xs text-[#4F6358] mt-1">
                Source: {selected.advisorySource}
              </p>
            </div>
            <div className="flex items-center gap-6 text-right">
              <div>
                <p className="text-xs text-[#4F6358]">Status</p>
                <p
                  className={`text-sm font-semibold ${
                    selected.isHealthy ? 'text-[#15803D]' : 'text-[#B91C1C]'
                  }`}
                >
                  {selected.isHealthy ? 'Healthy' : `Diseased (${selected.severity})`}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#4F6358]">Confidence</p>
                <p className="font-mono text-lg font-semibold text-[#14221B] tabular-nums">
                  {selected.confidenceScore.toFixed(1)}%
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12">
            <div className="lg:col-span-5 p-6 bg-[#F7F9F7] border-b lg:border-b-0 lg:border-r border-[#DCE4DD]">
              <img
                src={selected.imagePath}
                alt={`Leaf scan for ${selected.cropName}`}
                referrerPolicy="no-referrer"
                className="w-full rounded-lg border border-[#DCE4DD] object-cover max-h-80"
              />
              {selected.imageQualityNote && (
                <p className="text-xs text-[#4F6358] mt-3 leading-relaxed">
                  {selected.imageQualityNote}
                </p>
              )}
            </div>

            <div className="lg:col-span-7 p-6 space-y-5 text-sm">
              <div>
                <h2 className="text-xs font-semibold text-[#14221B]">
                  Visual Diagnosis Summary
                </h2>
                <p className="text-[#4F6358] mt-1 leading-relaxed">
                  {selected.aiSummary}
                </p>
              </div>
              <div className="pt-4 border-t border-[#EEF3EE]">
                <h2 className="text-xs font-semibold text-[#14221B]">
                  Observed Leaf Symptoms
                </h2>
                <p className="text-[#4F6358] mt-1 leading-relaxed">
                  {selected.visibleSymptoms}
                </p>
              </div>
              <div className="pt-4 border-t border-[#EEF3EE]">
                <h2 className="text-xs font-semibold text-[#14221B]">
                  Recommended Treatment & Care
                </h2>
                <p className="text-[#4F6358] mt-1 whitespace-pre-line leading-relaxed">
                  {selected.recommendedTreatment}
                </p>
              </div>
              <div className="pt-4 border-t border-[#EEF3EE]">
                <h2 className="text-xs font-semibold text-[#14221B]">
                  Prevention Methods
                </h2>
                <p className="text-[#4F6358] mt-1 leading-relaxed">
                  {selected.preventionMethods}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#14221B] tracking-tight">
          Detection History & Reports
        </h1>
        <p className="text-sm text-[#4F6358] mt-1">
          Search past crop leaf scans, inspect full diagnostic records, and
          export formatted PDF pathology reports.
        </p>
      </div>

      <div className="bg-white border border-[#DCE4DD] rounded-xl p-4 flex flex-col sm:flex-row gap-4 sm:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[#4F6358] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by crop, disease, or symptom..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-[#F7F9F7] border border-[#DCE4DD] rounded-lg focus:outline-none focus:border-[#165B3A]"
          />
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#EEF3EE] rounded-lg">
          {(['all', 'healthy', 'diseased'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md capitalize transition-colors cursor-pointer ${
                statusFilter === tab
                  ? 'bg-white text-[#14221B] shadow-sm'
                  : 'text-[#4F6358] hover:text-[#14221B]'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="h-56 bg-white border border-[#DCE4DD] rounded-xl animate-pulse" />
      ) : filtered.length === 0 ? (
        <div className="p-10 text-center bg-white border border-[#DCE4DD] rounded-xl">
          <p className="text-sm text-[#4F6358]">
            No detection reports found matching your filters.
          </p>
        </div>
      ) : (
        <div className="bg-white border border-[#DCE4DD] rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#DCE4DD] bg-[#F7F9F7] text-xs font-medium text-[#4F6358]">
                  <th className="py-3 px-4">Specimen</th>
                  <th className="py-3 px-4">Crop & Diagnosis</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Confidence</th>
                  <th className="py-3 px-4 text-right">Timestamp</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF3EE] text-sm">
                {filtered.map((row) => (
                  <tr key={row.id} className="hover:bg-[#F7F9F7]">
                    <td className="py-3 px-4">
                      <img
                        src={row.imagePath}
                        alt={row.cropName}
                        referrerPolicy="no-referrer"
                        className="w-12 h-9 rounded object-cover border border-[#DCE4DD]"
                      />
                    </td>
                    <td className="py-3 px-4">
                      <button
                        type="button"
                        onClick={() => setSelected(row)}
                        className="text-left hover:underline cursor-pointer"
                      >
                        <p className="font-medium text-[#14221B]">
                          {row.cropName} · {row.predictedDisease}
                        </p>
                        <p className="text-xs text-[#4F6358] line-clamp-1 max-w-sm">
                          {row.visibleSymptoms}
                        </p>
                      </button>
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={
                          row.isHealthy
                            ? 'text-[#15803D] font-medium'
                            : 'text-[#B91C1C] font-medium'
                        }
                      >
                        {row.isHealthy ? 'Healthy' : row.severity}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-[#14221B]">
                      {row.confidenceScore.toFixed(1)}%
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs tabular-nums text-[#4F6358]">
                      {new Date(row.createdAt).toLocaleDateString()}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setSelected(row)}
                          className="text-xs font-medium text-[#165B3A] hover:underline cursor-pointer"
                        >
                          View
                        </button>
                        <button
                          type="button"
                          onClick={() => downloadDetectionPdfReport(row, farmerName)}
                          aria-label={`Download PDF for report ${row.id}`}
                          className="p-1.5 text-[#4F6358] hover:text-[#165B3A] cursor-pointer"
                        >
                          <Download className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(row.id)}
                          aria-label={`Delete report ${row.id}`}
                          className="p-1.5 text-[#4F6358] hover:text-[#B91C1C] cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
