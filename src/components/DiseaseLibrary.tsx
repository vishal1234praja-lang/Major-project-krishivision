import { useEffect, useState } from 'react';
import { ChevronDown, ChevronUp, Search, ShieldCheck } from 'lucide-react';
import type { CropRecord, DiseaseRecord } from '../types/krishi';

export function DiseaseLibrary() {
  const [crops, setCrops] = useState<CropRecord[]>([]);
  const [diseases, setDiseases] = useState<DiseaseRecord[]>([]);
  const [search, setSearch] = useState('');
  const [selectedCropId, setSelectedCropId] = useState('');
  const [pathogenFilter, setPathogenFilter] = useState('All');
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/crops')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.crops) setCrops(d.crops);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const params = new URLSearchParams();
    if (search.trim()) params.set('search', search.trim());
    if (selectedCropId) params.set('cropId', selectedCropId);
    if (pathogenFilter !== 'All') params.set('pathogenType', pathogenFilter);

    fetch(`/api/diseases?${params.toString()}`)
      .then((r) => (r.ok ? r.json() : { diseases: [] }))
      .then((d) => {
        if (active) {
          setDiseases(d.diseases ?? []);
          if (d.diseases?.length && expandedId === null) {
            setExpandedId(d.diseases[0].id);
          }
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [search, selectedCropId, pathogenFilter]);

  const pathogenTypes = ['All', 'Fungal', 'Oomycete', 'Bacterial', 'Viral'];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#14221B] tracking-tight">
          Disease Knowledge Library
        </h1>
        <p className="text-sm text-[#4F6358] mt-1">
          Search verified crop diseases, diagnostic symptoms, environmental
          triggers, and safe IPM management practices.
        </p>
      </div>

      {/* Filter Toolbar */}
      <div className="bg-white border border-[#DCE4DD] rounded-xl p-4 flex flex-col lg:flex-row gap-4 lg:items-center justify-between">
        <div className="flex flex-col sm:flex-row gap-3 flex-1">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-[#4F6358] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search disease, scientific name, or symptom..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-[#F7F9F7] border border-[#DCE4DD] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#165B3A]/30 focus:border-[#165B3A]"
            />
          </div>

          <select
            value={selectedCropId}
            onChange={(e) => setSelectedCropId(e.target.value)}
            aria-label="Filter by crop"
            className="px-3 py-2 text-sm bg-[#F7F9F7] border border-[#DCE4DD] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#165B3A]/30 focus:border-[#165B3A]"
          >
            <option value="">All Crops</option>
            {crops.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#EEF3EE] rounded-lg overflow-x-auto">
          {pathogenTypes.map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => setPathogenFilter(type)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                pathogenFilter === type
                  ? 'bg-white text-[#14221B] shadow-sm'
                  : 'text-[#4F6358] hover:text-[#14221B]'
              }`}
            >
              {type}
            </button>
          ))}
        </div>
      </div>

      {/* Results List */}
      {loading ? (
        <div className="space-y-4 animate-pulse">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-28 bg-white border border-[#DCE4DD] rounded-xl"
            />
          ))}
        </div>
      ) : diseases.length === 0 ? (
        <div className="p-10 text-center bg-white border border-[#DCE4DD] rounded-xl">
          <p className="text-sm text-[#4F6358]">
            No crop diseases matched your current search and filter criteria.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {diseases.map((item) => {
            const isOpen = expandedId === item.id;
            return (
              <article
                key={item.id}
                className="bg-white border border-[#DCE4DD] rounded-xl overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setExpandedId(isOpen ? null : item.id)}
                  className="w-full px-6 py-5 text-left flex items-start justify-between gap-4 hover:bg-[#F7F9F7]/60 transition-colors cursor-pointer"
                >
                  <div className="min-w-0">
                    <p className="text-xs text-[#4F6358]">
                      {item.cropName} · {item.pathogenType} · Severity:{' '}
                      <span
                        className={
                          item.severityLevel === 'Critical' ||
                          item.severityLevel === 'High'
                            ? 'text-[#B91C1C] font-medium'
                            : 'text-[#B45309] font-medium'
                        }
                      >
                        {item.severityLevel}
                      </span>
                    </p>
                    <h2 className="font-display text-lg font-semibold text-[#14221B] mt-1">
                      {item.name}
                      {item.scientificName && (
                        <span className="font-sans text-xs italic font-normal text-[#4F6358] ml-2">
                          ({item.scientificName})
                        </span>
                      )}
                    </h2>
                    <p className="text-sm text-[#4F6358] mt-1.5 line-clamp-2">
                      {item.description}
                    </p>
                  </div>
                  <div className="shrink-0 mt-1 text-[#4F6358]">
                    {isOpen ? (
                      <ChevronUp className="w-5 h-5" />
                    ) : (
                      <ChevronDown className="w-5 h-5" />
                    )}
                  </div>
                </button>

                {isOpen && (
                  <div className="px-6 pb-6 pt-2 border-t border-[#EEF3EE] space-y-5">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-sm">
                      <div>
                        <h3 className="text-xs font-semibold text-[#14221B]">
                          Visible Symptoms
                        </h3>
                        <p className="text-[#4F6358] mt-1 leading-relaxed">
                          {item.symptoms}
                        </p>
                      </div>
                      <div>
                        <h3 className="text-xs font-semibold text-[#14221B]">
                          Primary Causes
                        </h3>
                        <p className="text-[#4F6358] mt-1 leading-relaxed">
                          {item.causes}
                        </p>
                      </div>
                      <div>
                        <h3 className="text-xs font-semibold text-[#14221B]">
                          Conducive Environmental Conditions
                        </h3>
                        <p className="text-[#4F6358] mt-1 leading-relaxed">
                          {item.environmentalConditions}
                        </p>
                      </div>
                      <div>
                        <h3 className="text-xs font-semibold text-[#14221B]">
                          Prevention Methods
                        </h3>
                        <p className="text-[#4F6358] mt-1 leading-relaxed">
                          {item.preventionMethods}
                        </p>
                      </div>
                    </div>

                    {item.treatments.length > 0 && (
                      <div className="pt-4 border-t border-[#EEF3EE] space-y-3">
                        <div className="flex items-center gap-2 text-xs font-semibold text-[#165B3A]">
                          <ShieldCheck className="w-4 h-4" />
                          <span>Verified Agricultural Treatment Protocols</span>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {item.treatments.map((t) => (
                            <div
                              key={t.id}
                              className="p-4 rounded-lg bg-[#F7F9F7] border border-[#DCE4DD] text-sm space-y-2"
                            >
                              <p className="text-xs text-[#4F6358]">
                                {t.treatmentType}
                              </p>
                              <p className="font-semibold text-[#14221B]">
                                {t.title}
                              </p>
                              <p className="text-xs text-[#4F6358] leading-relaxed">
                                {t.instructions}
                              </p>
                              {t.irrigationAdvice && (
                                <p className="text-xs text-[#4F6358]">
                                  <span className="font-medium text-[#14221B]">
                                    Irrigation:{' '}
                                  </span>
                                  {t.irrigationAdvice}
                                </p>
                              )}
                              {t.soilHealthTip && (
                                <p className="text-xs text-[#4F6358]">
                                  <span className="font-medium text-[#14221B]">
                                    Soil Care:{' '}
                                  </span>
                                  {t.soilHealthTip}
                                </p>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
