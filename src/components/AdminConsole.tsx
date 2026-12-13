import { useEffect, useState, type FormEvent } from 'react';
import {
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip,
} from 'chart.js';
import { Bar, Line } from 'react-chartjs-2';
import { Plus, Trash2 } from 'lucide-react';
import { authFetch } from '../lib/firebase';
import type {
  AdminOverviewData,
  CropRecord,
  DiseaseRecord,
} from '../types/krishi';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  Tooltip,
  Legend,
);

export function AdminDashboardView() {
  const [data, setData] = useState<AdminOverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    authFetch('/api/admin/overview')
      .then(async (r) => {
        const json = await r.json();
        if (!r.ok) throw new Error(json.error || 'Failed to load admin metrics');
        return json as AdminOverviewData;
      })
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err: unknown) => {
        if (active)
          setError(
            err instanceof Error ? err.message : 'Unable to load admin view.',
          );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-28 bg-white border border-[#DCE4DD] rounded-xl"
            />
          ))}
        </div>
        <div className="h-72 bg-white border border-[#DCE4DD] rounded-xl" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-6 bg-white border border-[#DCE4DD] rounded-xl text-sm text-[#B91C1C]">
        {error || 'Administrator overview unavailable.'}
      </div>
    );
  }

  const monthlyLineData = {
    labels:
      data.monthlyStats.length > 0
        ? data.monthlyStats.map((m) => m.month)
        : ['Current'],
    datasets: [
      {
        label: 'Healthy Scans',
        data:
          data.monthlyStats.length > 0
            ? data.monthlyStats.map((m) => m.healthy)
            : [0],
        borderColor: '#165B3A',
        backgroundColor: 'rgba(22, 91, 58, 0.12)',
        tension: 0.25,
      },
      {
        label: 'Diseased Scans',
        data:
          data.monthlyStats.length > 0
            ? data.monthlyStats.map((m) => m.diseased)
            : [0],
        borderColor: '#C2410C',
        backgroundColor: 'rgba(194, 65, 12, 0.12)',
        tension: 0.25,
      },
    ],
  };

  const commonDiseaseBar = {
    labels:
      data.commonDiseases.length > 0
        ? data.commonDiseases.map((d) => d.name)
        : ['No diseases logged'],
    datasets: [
      {
        label: 'Detections',
        data:
          data.commonDiseases.length > 0
            ? data.commonDiseases.map((d) => d.count)
            : [0],
        backgroundColor: '#165B3A',
        borderRadius: 4,
      },
    ],
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#14221B] tracking-tight">
          Administrator Analytics Dashboard
        </h1>
        <p className="text-sm text-[#4F6358] mt-1">
          Platform-wide scan activity, registered farmer metrics, disease
          prevalence, and audit logs.
        </p>
      </div>

      {/* 4 System KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 bg-white border border-[#DCE4DD] rounded-xl">
          <p className="text-xs text-[#4F6358]">Registered Users</p>
          <p className="font-mono text-3xl font-semibold text-[#14221B] mt-2 tabular-nums">
            {data.metrics.totalUsers}
          </p>
          <p className="text-xs text-[#4F6358] mt-1">
            {data.metrics.totalCrops} crops · {data.metrics.totalDiseases}{' '}
            diseases
          </p>
        </div>
        <div className="p-5 bg-white border border-[#DCE4DD] rounded-xl">
          <p className="text-xs text-[#4F6358]">Total Image Scans</p>
          <p className="font-mono text-3xl font-semibold text-[#14221B] mt-2 tabular-nums">
            {data.metrics.totalScans}
          </p>
          <p className="text-xs text-[#4F6358] mt-1">
            Persisted in detection_history
          </p>
        </div>
        <div className="p-5 bg-white border border-[#DCE4DD] rounded-xl">
          <p className="text-xs text-[#4F6358]">Healthy Detections</p>
          <p className="font-mono text-3xl font-semibold text-[#15803D] mt-2 tabular-nums">
            {data.metrics.healthyScans}
          </p>
        </div>
        <div className="p-5 bg-white border border-[#DCE4DD] rounded-xl">
          <p className="text-xs text-[#4F6358]">Diseased Detections</p>
          <p className="font-mono text-3xl font-semibold text-[#B91C1C] mt-2 tabular-nums">
            {data.metrics.diseasedScans}
          </p>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-[#DCE4DD] rounded-xl p-6">
          <h2 className="font-display text-base font-semibold text-[#14221B] mb-4">
            Monthly Detection Trends
          </h2>
          <div className="h-60">
            <Line
              data={monthlyLineData}
              options={{
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                  y: { beginAtZero: true, ticks: { stepSize: 1 } },
                },
                plugins: { legend: { position: 'bottom' } },
              }}
            />
          </div>
        </div>
        <div className="lg:col-span-5 bg-white border border-[#DCE4DD] rounded-xl p-6">
          <h2 className="font-display text-base font-semibold text-[#14221B] mb-4">
            Most Common Crop Diseases
          </h2>
          <div className="h-60">
            <Bar
              data={commonDiseaseBar}
              options={{
                responsive: true,
                maintainAspectRatio: false,
                indexAxis: 'y',
                scales: { x: { beginAtZero: true, ticks: { stepSize: 1 } } },
                plugins: { legend: { display: false } },
              }}
            />
          </div>
        </div>
      </div>

      {/* Recent Scans & Activity Audit Log */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-[#DCE4DD] rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-[#DCE4DD]">
            <h2 className="font-display text-base font-semibold text-[#14221B]">
              Recent Platform Detections
            </h2>
          </div>
          {data.recentDetections.length === 0 ? (
            <p className="p-6 text-sm text-[#4F6358]">
              No leaf scans submitted on the platform yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-[#DCE4DD] bg-[#F7F9F7] text-xs font-medium text-[#4F6358]">
                    <th className="py-2.5 px-4">User</th>
                    <th className="py-2.5 px-4">Crop & Result</th>
                    <th className="py-2.5 px-4 text-right">Confidence</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF3EE]">
                  {data.recentDetections.map((d) => (
                    <tr key={d.id}>
                      <td className="py-2.5 px-4 text-xs text-[#4F6358]">
                        {d.userName || d.userEmail}
                      </td>
                      <td className="py-2.5 px-4 font-medium text-[#14221B]">
                        {d.cropName} · {d.predictedDisease}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono text-xs tabular-nums">
                        {d.confidenceScore.toFixed(1)}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 bg-white border border-[#DCE4DD] rounded-xl p-6">
          <h2 className="font-display text-base font-semibold text-[#14221B] mb-4">
            Admin Activity Audit Log
          </h2>
          {data.activityLogs.length === 0 ? (
            <p className="text-xs text-[#4F6358]">
              Administrative changes to crops, diseases, and users appear here.
            </p>
          ) : (
            <div className="divide-y divide-[#EEF3EE] text-xs">
              {data.activityLogs.map((log) => (
                <div key={log.id} className="py-2.5">
                  <p className="font-medium text-[#14221B]">
                    {log.action} ·{' '}
                    <span className="font-normal text-[#4F6358]">
                      {log.adminName}
                    </span>
                  </p>
                  <p className="text-[#4F6358] mt-0.5">{log.details}</p>
                  <p className="font-mono text-[11px] text-[#4F6358] mt-0.5 tabular-nums">
                    {new Date(log.createdAt).toLocaleString()}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function AdminCatalogView() {
  const [crops, setCrops] = useState<CropRecord[]>([]);
  const [diseases, setDiseases] = useState<DiseaseRecord[]>([]);
  const [activeTab, setActiveTab] = useState<'diseases' | 'crops'>('diseases');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // New Crop Form
  const [cropName, setCropName] = useState('');
  const [cropSci, setCropSci] = useState('');
  const [cropCategory, setCropCategory] = useState('Vegetable');
  const [cropSeason, setCropSeason] = useState('Kharif');

  // New Disease Form
  const [dCropId, setDCropId] = useState('');
  const [dName, setDName] = useState('');
  const [dSci, setDSci] = useState('');
  const [dPathogen, setDPathogen] = useState('Fungal');
  const [dSeverity, setDSeverity] = useState('Moderate');
  const [dDesc, setDDesc] = useState('');
  const [dSymptoms, setDSymptoms] = useState('');
  const [dPrevention, setDPrevention] = useState('');
  const [dTreatmentTitle, setDTreatmentTitle] = useState('');
  const [dTreatmentText, setDTreatmentText] = useState('');

  const loadCatalog = async () => {
    const [cRes, dRes] = await Promise.all([
      fetch('/api/crops'),
      fetch('/api/diseases'),
    ]);
    const cJson = await cRes.json();
    const dJson = await dRes.json();
    if (cJson.crops) {
      setCrops(cJson.crops);
      if (!dCropId && cJson.crops.length > 0) {
        setDCropId(String(cJson.crops[0].id));
      }
    }
    if (dJson.diseases) setDiseases(dJson.diseases);
  };

  useEffect(() => {
    void loadCatalog();
  }, []);

  const handleAddCrop = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const res = await authFetch('/api/admin/crops', {
        method: 'POST',
        body: JSON.stringify({
          name: cropName,
          scientificName: cropSci,
          category: cropCategory,
          season: cropSeason,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Could not add crop.');
      setCropName('');
      setCropSci('');
      await loadCatalog();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to create crop.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteCrop = async (id: number) => {
    const res = await authFetch(`/api/admin/crops/${id}`, { method: 'DELETE' });
    if (!res.ok) {
      const j = await res.json().catch(() => ({}));
      setError(j.error || 'Cannot delete crop currently linked to farmer plots.');
      return;
    }
    await loadCatalog();
  };

  const handleAddDisease = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const res = await authFetch('/api/admin/diseases', {
        method: 'POST',
        body: JSON.stringify({
          cropId: Number(dCropId),
          name: dName,
          scientificName: dSci,
          pathogenType: dPathogen,
          severityLevel: dSeverity,
          description: dDesc,
          symptoms: dSymptoms,
          preventionMethods: dPrevention,
          treatmentTitle: dTreatmentTitle || 'Verified Field Management',
          treatmentType: 'Cultural & IPM',
          treatmentInstructions: dTreatmentText,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Could not create disease.');
      setDName('');
      setDSci('');
      setDDesc('');
      setDSymptoms('');
      setDPrevention('');
      setDTreatmentTitle('');
      setDTreatmentText('');
      await loadCatalog();
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'Failed to create disease record.',
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteDisease = async (id: number) => {
    const res = await authFetch(`/api/admin/diseases/${id}`, {
      method: 'DELETE',
    });
    if (res.ok) await loadCatalog();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#14221B] tracking-tight">
            Manage Crops & Disease Catalog
          </h1>
          <p className="text-sm text-[#4F6358] mt-1">
            Add or remove verified crops, foliar disease records, and safe IPM
            treatment protocols.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#EEF3EE] rounded-lg">
          <button
            type="button"
            onClick={() => setActiveTab('diseases')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
              activeTab === 'diseases'
                ? 'bg-white text-[#14221B] shadow-sm'
                : 'text-[#4F6358]'
            }`}
          >
            Diseases ({diseases.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('crops')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
              activeTab === 'crops'
                ? 'bg-white text-[#14221B] shadow-sm'
                : 'text-[#4F6358]'
            }`}
          >
            Crops ({crops.length})
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-lg border border-[#FCA5A5] bg-[#FEF2F2] text-sm text-[#B91C1C]">
          {error}
        </div>
      )}

      {activeTab === 'diseases' ? (
        <div className="space-y-6">
          <form
            onSubmit={handleAddDisease}
            className="bg-white border border-[#DCE4DD] rounded-xl p-6 space-y-4"
          >
            <h2 className="font-display text-base font-semibold text-[#14221B]">
              Add Verified Disease & Treatment Record
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#4F6358] mb-1">
                  Crop
                </label>
                <select
                  required
                  value={dCropId}
                  onChange={(e) => setDCropId(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[#F7F9F7] border border-[#DCE4DD] rounded-lg"
                >
                  {crops.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4F6358] mb-1">
                  Disease Name
                </label>
                <input
                  type="text"
                  required
                  value={dName}
                  onChange={(e) => setDName(e.target.value)}
                  placeholder="e.g. Powdery Mildew"
                  className="w-full px-3 py-2 text-sm bg-[#F7F9F7] border border-[#DCE4DD] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4F6358] mb-1">
                  Scientific Name
                </label>
                <input
                  type="text"
                  value={dSci}
                  onChange={(e) => setDSci(e.target.value)}
                  placeholder="e.g. Leveillula taurica"
                  className="w-full px-3 py-2 text-sm bg-[#F7F9F7] border border-[#DCE4DD] rounded-lg"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-medium text-[#4F6358] mb-1">
                    Pathogen
                  </label>
                  <select
                    value={dPathogen}
                    onChange={(e) => setDPathogen(e.target.value)}
                    className="w-full px-2.5 py-2 text-sm bg-[#F7F9F7] border border-[#DCE4DD] rounded-lg"
                  >
                    <option value="Fungal">Fungal</option>
                    <option value="Bacterial">Bacterial</option>
                    <option value="Viral">Viral</option>
                    <option value="Oomycete">Oomycete</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#4F6358] mb-1">
                    Severity
                  </label>
                  <select
                    value={dSeverity}
                    onChange={(e) => setDSeverity(e.target.value)}
                    className="w-full px-2.5 py-2 text-sm bg-[#F7F9F7] border border-[#DCE4DD] rounded-lg"
                  >
                    <option value="Low">Low</option>
                    <option value="Moderate">Moderate</option>
                    <option value="High">High</option>
                    <option value="Critical">Critical</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#4F6358] mb-1">
                  Disease Overview
                </label>
                <textarea
                  rows={2}
                  required
                  value={dDesc}
                  onChange={(e) => setDDesc(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[#F7F9F7] border border-[#DCE4DD] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4F6358] mb-1">
                  Diagnostic Symptoms
                </label>
                <textarea
                  rows={2}
                  required
                  value={dSymptoms}
                  onChange={(e) => setDSymptoms(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[#F7F9F7] border border-[#DCE4DD] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4F6358] mb-1">
                  Prevention Methods
                </label>
                <textarea
                  rows={2}
                  required
                  value={dPrevention}
                  onChange={(e) => setDPrevention(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[#F7F9F7] border border-[#DCE4DD] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4F6358] mb-1">
                  Verified IPM Treatment Instructions
                </label>
                <textarea
                  rows={2}
                  required
                  value={dTreatmentText}
                  onChange={(e) => setDTreatmentText(e.target.value)}
                  placeholder="Safe cultural, sanitation, and extension-verified care steps"
                  className="w-full px-3 py-2 text-sm bg-[#F7F9F7] border border-[#DCE4DD] rounded-lg"
                />
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#165B3A] rounded-lg hover:bg-[#11482E] cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                {saving ? 'Saving...' : 'Add Disease Record'}
              </button>
            </div>
          </form>

          <div className="bg-white border border-[#DCE4DD] rounded-xl overflow-hidden">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#DCE4DD] bg-[#F7F9F7] text-xs font-medium text-[#4F6358]">
                  <th className="py-3 px-4">Crop</th>
                  <th className="py-3 px-4">Disease</th>
                  <th className="py-3 px-4">Pathogen</th>
                  <th className="py-3 px-4">Severity</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF3EE]">
                {diseases.map((d) => (
                  <tr key={d.id}>
                    <td className="py-3 px-4 font-medium text-[#14221B]">
                      {d.cropName}
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-medium text-[#14221B]">{d.name}</p>
                      {d.scientificName && (
                        <p className="text-xs italic text-[#4F6358]">
                          {d.scientificName}
                        </p>
                      )}
                    </td>
                    <td className="py-3 px-4 text-[#4F6358]">
                      {d.pathogenType}
                    </td>
                    <td className="py-3 px-4 text-[#4F6358]">
                      {d.severityLevel}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => handleDeleteDisease(d.id)}
                        aria-label={`Delete ${d.name}`}
                        className="p-1.5 text-[#4F6358] hover:text-[#B91C1C] cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          <form
            onSubmit={handleAddCrop}
            className="bg-white border border-[#DCE4DD] rounded-xl p-6 space-y-4"
          >
            <h2 className="font-display text-base font-semibold text-[#14221B]">
              Add Crop to Platform Catalog
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <input
                type="text"
                required
                value={cropName}
                onChange={(e) => setCropName(e.target.value)}
                placeholder="Crop Name (e.g. Sugarcane)"
                className="px-3 py-2 text-sm bg-[#F7F9F7] border border-[#DCE4DD] rounded-lg"
              />
              <input
                type="text"
                value={cropSci}
                onChange={(e) => setCropSci(e.target.value)}
                placeholder="Scientific Name"
                className="px-3 py-2 text-sm bg-[#F7F9F7] border border-[#DCE4DD] rounded-lg"
              />
              <select
                value={cropCategory}
                onChange={(e) => setCropCategory(e.target.value)}
                className="px-3 py-2 text-sm bg-[#F7F9F7] border border-[#DCE4DD] rounded-lg"
              >
                <option value="Vegetable">Vegetable</option>
                <option value="Cereal">Cereal</option>
                <option value="Fruit">Fruit</option>
                <option value="Cash Crop">Cash Crop</option>
                <option value="Pulse">Pulse</option>
              </select>
              <input
                type="text"
                required
                value={cropSeason}
                onChange={(e) => setCropSeason(e.target.value)}
                placeholder="Season (e.g. Kharif)"
                className="px-3 py-2 text-sm bg-[#F7F9F7] border border-[#DCE4DD] rounded-lg"
              />
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#165B3A] rounded-lg hover:bg-[#11482E] cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Add Crop
              </button>
            </div>
          </form>

          <div className="bg-white border border-[#DCE4DD] rounded-xl overflow-hidden">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#DCE4DD] bg-[#F7F9F7] text-xs font-medium text-[#4F6358]">
                  <th className="py-3 px-4">Crop</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Season</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF3EE]">
                {crops.map((c) => (
                  <tr key={c.id}>
                    <td className="py-3 px-4 font-medium text-[#14221B]">
                      {c.name}{' '}
                      {c.scientificName && (
                        <span className="text-xs italic font-normal text-[#4F6358]">
                          ({c.scientificName})
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-[#4F6358]">{c.category}</td>
                    <td className="py-3 px-4 text-[#4F6358]">{c.season}</td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => handleDeleteCrop(c.id)}
                        aria-label={`Delete ${c.name}`}
                        className="p-1.5 text-[#4F6358] hover:text-[#B91C1C] cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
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

export function AdminUsersView({ currentUserId }: { currentUserId: number }) {
  const [users, setUsers] = useState<AdminOverviewData['users']>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadUsers = async () => {
    setLoading(true);
    try {
      const res = await authFetch('/api/admin/overview');
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to load users.');
      setUsers(json.users ?? []);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to load users.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadUsers();
  }, []);

  const updateUser = async (
    id: number,
    updates: { role?: 'farmer' | 'admin'; isActive?: boolean },
  ) => {
    setError(null);
    const res = await authFetch(`/api/admin/users/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(updates),
    });
    const json = await res.json();
    if (!res.ok) {
      setError(json.error || 'Failed to update user.');
      return;
    }
    await loadUsers();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#14221B] tracking-tight">
          User Account Management
        </h1>
        <p className="text-sm text-[#4F6358] mt-1">
          Review registered farmers and administrators, adjust roles, and manage
          account status.
        </p>
      </div>

      {error && (
        <div className="p-3.5 rounded-lg border border-[#FCA5A5] bg-[#FEF2F2] text-sm text-[#B91C1C]">
          {error}
        </div>
      )}

      {loading ? (
        <div className="h-48 bg-white border border-[#DCE4DD] rounded-xl animate-pulse" />
      ) : (
        <div className="bg-white border border-[#DCE4DD] rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#DCE4DD] bg-[#F7F9F7] text-xs font-medium text-[#4F6358]">
                  <th className="py-3 px-4">User</th>
                  <th className="py-3 px-4">Location</th>
                  <th className="py-3 px-4 text-right">Scans</th>
                  <th className="py-3 px-4">Role</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Joined</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF3EE]">
                {users.map((u) => {
                  const isSelf = u.id === currentUserId;
                  return (
                    <tr key={u.id}>
                      <td className="py-3 px-4">
                        <p className="font-medium text-[#14221B]">
                          {u.fullName}{' '}
                          {isSelf && (
                            <span className="text-xs font-normal text-[#165B3A]">
                              (You)
                            </span>
                          )}
                        </p>
                        <p className="text-xs text-[#4F6358]">{u.email}</p>
                      </td>
                      <td className="py-3 px-4 text-xs text-[#4F6358]">
                        {u.location || 'Not set'}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-[#14221B]">
                        {u.scanCount}
                      </td>
                      <td className="py-3 px-4">
                        <select
                          disabled={isSelf}
                          value={u.role}
                          onChange={(e) =>
                            updateUser(u.id, {
                              role: e.target.value as 'farmer' | 'admin',
                            })
                          }
                          className="text-xs px-2.5 py-1.5 rounded-md border border-[#DCE4DD] bg-[#F7F9F7] disabled:opacity-60"
                        >
                          <option value="farmer">Farmer</option>
                          <option value="admin">Admin</option>
                        </select>
                      </td>
                      <td className="py-3 px-4">
                        <button
                          type="button"
                          disabled={isSelf}
                          onClick={() =>
                            updateUser(u.id, { isActive: !u.isActive })
                          }
                          className={`text-xs font-medium disabled:opacity-50 cursor-pointer ${
                            u.isActive ? 'text-[#15803D]' : 'text-[#B91C1C]'
                          }`}
                        >
                          {u.isActive ? 'Active' : 'Suspended'}
                        </button>
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs tabular-nums text-[#4F6358]">
                        {new Date(u.createdAt).toLocaleDateString()}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
