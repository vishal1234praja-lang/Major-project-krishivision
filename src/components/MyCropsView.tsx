import { useEffect, useState, type FormEvent } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { authFetch } from '../lib/firebase';
import type { CropRecord, UserCropRecord } from '../types/krishi';

export function MyCropsView() {
  const [catalogCrops, setCatalogCrops] = useState<CropRecord[]>([]);
  const [plots, setPlots] = useState<UserCropRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [cropId, setCropId] = useState('');
  const [variety, setVariety] = useState('');
  const [sowingDate, setSowingDate] = useState(
    new Date().toISOString().slice(0, 10),
  );
  const [fieldSizeAcres, setFieldSizeAcres] = useState('1.5');
  const [fieldLocation, setFieldLocation] = useState('');
  const [notes, setNotes] = useState('');

  const loadData = async () => {
    setLoading(true);
    try {
      const [cRes, uRes] = await Promise.all([
        fetch('/api/crops'),
        authFetch('/api/user-crops'),
      ]);
      const cJson = await cRes.json();
      const uJson = await uRes.json();
      if (cJson.crops) {
        setCatalogCrops(cJson.crops);
        if (!cropId && cJson.crops.length > 0) {
          setCropId(String(cJson.crops[0].id));
        }
      }
      if (uJson.crops) setPlots(uJson.crops);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load crops.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const handleAddCrop = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await authFetch('/api/user-crops', {
        method: 'POST',
        body: JSON.stringify({
          cropId: Number(cropId),
          variety,
          sowingDate,
          fieldSizeAcres: Number(fieldSizeAcres),
          fieldLocation,
          notes,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Could not add crop plot.');
      setVariety('');
      setFieldLocation('');
      setNotes('');
      setShowForm(false);
      await loadData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to save crop.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusChange = async (id: number, healthStatus: string) => {
    try {
      const res = await authFetch(`/api/user-crops/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ healthStatus }),
      });
      if (res.ok) {
        setPlots((prev) =>
          prev.map((p) => (p.id === id ? { ...p, healthStatus } : p)),
        );
      }
    } catch {
      // ignore transient error
    }
  };

  const handleDelete = async (id: number) => {
    try {
      const res = await authFetch(`/api/user-crops/${id}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        setPlots((prev) => prev.filter((p) => p.id !== id));
      }
    } catch {
      // ignore
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#14221B] tracking-tight">
            My Crops & Field Plots
          </h1>
          <p className="text-sm text-[#4F6358] mt-1">
            Maintain crop varieties, sowing dates, acreage, and linked leaf
            health records across your fields.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowForm((s) => !s)}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#165B3A] rounded-lg hover:bg-[#11482E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          {showForm ? 'Close Form' : 'Add Crop Plot'}
        </button>
      </div>

      {error && (
        <div className="p-3.5 rounded-lg border border-[#FCA5A5] bg-[#FEF2F2] text-sm text-[#B91C1C]">
          {error}
        </div>
      )}

      {showForm && (
        <form
          onSubmit={handleAddCrop}
          className="bg-white border border-[#DCE4DD] rounded-xl p-6 space-y-4"
        >
          <h2 className="font-display text-base font-semibold text-[#14221B]">
            Register New Crop Record
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#4F6358] mb-1">
                Crop
              </label>
              <select
                required
                value={cropId}
                onChange={(e) => setCropId(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#F7F9F7] border border-[#DCE4DD] rounded-lg focus:outline-none focus:border-[#165B3A]"
              >
                {catalogCrops.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.season})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4F6358] mb-1">
                Crop Variety / Cultivar
              </label>
              <input
                type="text"
                required
                value={variety}
                onChange={(e) => setVariety(e.target.value)}
                placeholder="e.g. Arka Rakshak, Pusa Basmati"
                className="w-full px-3 py-2 text-sm bg-[#F7F9F7] border border-[#DCE4DD] rounded-lg focus:outline-none focus:border-[#165B3A]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4F6358] mb-1">
                Sowing Date
              </label>
              <input
                type="date"
                required
                value={sowingDate}
                onChange={(e) => setSowingDate(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#F7F9F7] border border-[#DCE4DD] rounded-lg focus:outline-none focus:border-[#165B3A]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4F6358] mb-1">
                Field Size (Acres)
              </label>
              <input
                type="number"
                step="0.1"
                min="0.1"
                required
                value={fieldSizeAcres}
                onChange={(e) => setFieldSizeAcres(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#F7F9F7] border border-[#DCE4DD] rounded-lg focus:outline-none focus:border-[#165B3A]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4F6358] mb-1">
                Plot / Block Location
              </label>
              <input
                type="text"
                value={fieldLocation}
                onChange={(e) => setFieldLocation(e.target.value)}
                placeholder="e.g. North Block, Plot B"
                className="w-full px-3 py-2 text-sm bg-[#F7F9F7] border border-[#DCE4DD] rounded-lg focus:outline-none focus:border-[#165B3A]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4F6358] mb-1">
                Field Notes
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Irrigation method, mulch, soil notes"
                className="w-full px-3 py-2 text-sm bg-[#F7F9F7] border border-[#DCE4DD] rounded-lg focus:outline-none focus:border-[#165B3A]"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-4 py-2 text-sm font-medium text-[#4F6358] hover:text-[#14221B] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 text-sm font-medium text-white bg-[#165B3A] rounded-lg hover:bg-[#11482E] disabled:opacity-60 cursor-pointer"
            >
              {submitting ? 'Saving...' : 'Save Crop Record'}
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="h-48 bg-white border border-[#DCE4DD] rounded-xl animate-pulse" />
      ) : plots.length === 0 ? (
        <div className="p-10 text-center bg-white border border-[#DCE4DD] rounded-xl">
          <p className="text-sm text-[#4F6358]">
            You haven&apos;t registered any field plots yet. Add your active
            crops to track sowing dates and link leaf disease scans to specific
            fields.
          </p>
          <button
            type="button"
            onClick={() => setShowForm(true)}
            className="mt-4 px-4 py-2 text-sm font-medium text-white bg-[#165B3A] rounded-lg hover:bg-[#11482E] cursor-pointer"
          >
            Add First Crop Plot
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {plots.map((plot) => (
            <div
              key={plot.id}
              className="bg-white border border-[#DCE4DD] rounded-xl p-5 flex flex-col justify-between space-y-4"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs text-[#4F6358]">
                      {plot.cropCategory} · {plot.cropSeason}
                    </p>
                    <h2 className="font-display text-lg font-semibold text-[#14221B] mt-0.5">
                      {plot.cropName} — {plot.variety}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDelete(plot.id)}
                    aria-label={`Delete ${plot.cropName} plot`}
                    className="p-1.5 text-[#4F6358] hover:text-[#B91C1C] transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-3 mt-4 pt-4 border-t border-[#EEF3EE] text-xs">
                  <div>
                    <p className="text-[#4F6358]">Sowing Date</p>
                    <p className="font-mono tabular-nums text-[#14221B] font-medium mt-0.5">
                      {plot.sowingDate}
                    </p>
                  </div>
                  <div>
                    <p className="text-[#4F6358]">Field Size</p>
                    <p className="font-mono tabular-nums text-[#14221B] font-medium mt-0.5">
                      {plot.fieldSizeAcres} acres
                    </p>
                  </div>
                  <div>
                    <p className="text-[#4F6358]">Linked Scans</p>
                    <p className="font-mono tabular-nums text-[#14221B] font-medium mt-0.5">
                      {plot.scanCount}
                    </p>
                  </div>
                </div>

                {plot.fieldLocation && (
                  <p className="text-xs text-[#4F6358] mt-3">
                    Block: {plot.fieldLocation}
                  </p>
                )}
                {plot.notes && (
                  <p className="text-xs text-[#4F6358] mt-1">{plot.notes}</p>
                )}
              </div>

              <div className="pt-3 border-t border-[#EEF3EE] flex items-center justify-between gap-3">
                <div className="text-xs text-[#4F6358]">
                  {plot.lastScan ? (
                    <span>
                      Last scan: {plot.lastScan.predictedDisease} (
                      <span className="font-mono tabular-nums">
                        {plot.lastScan.confidenceScore.toFixed(0)}%
                      </span>
                      )
                    </span>
                  ) : (
                    <span>No linked scans yet</span>
                  )}
                </div>

                <select
                  value={plot.healthStatus}
                  onChange={(e) => handleStatusChange(plot.id, e.target.value)}
                  aria-label="Update plot health status"
                  className={`text-xs font-medium px-2.5 py-1.5 rounded-md border border-[#DCE4DD] bg-[#F7F9F7] cursor-pointer ${
                    plot.healthStatus === 'Healthy'
                      ? 'text-[#15803D]'
                      : plot.healthStatus === 'Diseased'
                        ? 'text-[#B91C1C]'
                        : 'text-[#B45309]'
                  }`}
                >
                  <option value="Healthy">Healthy</option>
                  <option value="At Risk">At Risk</option>
                  <option value="Diseased">Diseased</option>
                  <option value="Harvested">Harvested</option>
                </select>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
