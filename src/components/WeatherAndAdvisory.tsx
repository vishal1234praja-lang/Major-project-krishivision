import { useEffect, useState, type FormEvent } from 'react';
import {
  CloudRain,
  Droplets,
  Info,
  Search,
  ShieldCheck,
  Thermometer,
  Wind,
} from 'lucide-react';
import { authFetch } from '../lib/firebase';
import type {
  CropRecord,
  DiseaseRecord,
  WeatherData,
  WeatherHistoryItem,
} from '../types/krishi';

export function WeatherDashboard({
  defaultLocation,
}: {
  defaultLocation: string;
}) {
  const [locationInput, setLocationInput] = useState(
    defaultLocation || 'Nashik, Maharashtra',
  );
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [history, setHistory] = useState<WeatherHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadWeather = async (loc: string) => {
    setLoading(true);
    setError(null);
    try {
      const res = await authFetch(
        `/api/weather?location=${encodeURIComponent(loc)}`,
      );
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to load weather.');
      setWeather(json.weather);
      setHistory(json.history ?? []);
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'Unable to fetch weather.',
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadWeather(defaultLocation || 'Nashik, Maharashtra');
  }, [defaultLocation]);

  const onSearch = (e: FormEvent) => {
    e.preventDefault();
    if (locationInput.trim()) void loadWeather(locationInput.trim());
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#14221B] tracking-tight">
            Agricultural Weather Dashboard
          </h1>
          <p className="text-sm text-[#4F6358] mt-1">
            Monitor temperature, humidity, rain probability, and wind conditions
            to time irrigation and anticipate fungal risk.
          </p>
        </div>

        <form onSubmit={onSearch} className="flex items-center gap-2 w-full md:w-auto">
          <div className="relative flex-1 md:w-64">
            <Search className="w-4 h-4 text-[#4F6358] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={locationInput}
              onChange={(e) => setLocationInput(e.target.value)}
              placeholder="City or district (e.g. Pune)"
              className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-[#DCE4DD] rounded-lg focus:outline-none focus:border-[#165B3A]"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="px-4 py-2 text-sm font-medium text-white bg-[#165B3A] rounded-lg hover:bg-[#11482E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Check Weather
          </button>
        </form>
      </div>

      {error && (
        <div className="p-4 rounded-xl border border-[#FCA5A5] bg-[#FEF2F2] text-sm text-[#B91C1C]">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 animate-pulse">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-28 bg-white border border-[#DCE4DD] rounded-xl"
            />
          ))}
        </div>
      ) : weather ? (
        <>
          {weather.dataSource === 'sample_demo' && (
            <div className="p-4 rounded-xl border border-[#F59E0B] bg-[#FFFBEB] flex items-start gap-3 text-sm text-[#78350F]">
              <Info className="w-5 h-5 text-[#B45309] shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Sample Weather Mode Active</p>
                <p className="mt-0.5 text-xs">
                  Live weather feeds could not be reached. Displaying clearly
                  labelled regional sample readings instead of live data. Set{' '}
                  <code className="font-mono">OPENWEATHER_API_KEY</code> in
                  environment secrets for OpenWeatherMap live feeds.
                </p>
              </div>
            </div>
          )}

          <div className="bg-white border border-[#DCE4DD] rounded-xl p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-5 border-b border-[#EEF3EE]">
              <div>
                <h2 className="font-display text-xl font-semibold text-[#14221B]">
                  {weather.location} — {weather.condition}
                </h2>
                <p className="text-xs text-[#4F6358] mt-0.5">
                  Source: {weather.sourceLabel} · Observed{' '}
                  {new Date(weather.observedAt).toLocaleTimeString()}
                </p>
              </div>
              <p className="text-sm font-medium">
                Foliar Disease Risk:{' '}
                <span
                  className={
                    weather.diseaseRiskLevel === 'High'
                      ? 'text-[#B91C1C] font-semibold'
                      : weather.diseaseRiskLevel === 'Moderate'
                        ? 'text-[#B45309] font-semibold'
                        : 'text-[#15803D] font-semibold'
                  }
                >
                  {weather.diseaseRiskLevel}
                </span>
              </p>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 pt-5">
              <div>
                <div className="flex items-center gap-1.5 text-xs text-[#4F6358]">
                  <Thermometer className="w-4 h-4 text-[#165B3A]" />
                  <span>Temperature</span>
                </div>
                <p className="font-mono text-3xl font-semibold text-[#14221B] mt-2 tabular-nums">
                  {weather.temperatureC}°C
                </p>
              </div>
              <div>
                <div className="flex items-center gap-1.5 text-xs text-[#4F6358]">
                  <Droplets className="w-4 h-4 text-[#165B3A]" />
                  <span>Humidity</span>
                </div>
                <p className="font-mono text-3xl font-semibold text-[#14221B] mt-2 tabular-nums">
                  {weather.humidityPct}%
                </p>
              </div>
              <div>
                <div className="flex items-center gap-1.5 text-xs text-[#4F6358]">
                  <CloudRain className="w-4 h-4 text-[#165B3A]" />
                  <span>Rain Probability</span>
                </div>
                <p className="font-mono text-3xl font-semibold text-[#14221B] mt-2 tabular-nums">
                  {weather.rainProbabilityPct}%
                </p>
              </div>
              <div>
                <div className="flex items-center gap-1.5 text-xs text-[#4F6358]">
                  <Wind className="w-4 h-4 text-[#165B3A]" />
                  <span>Wind Speed</span>
                </div>
                <p className="font-mono text-3xl font-semibold text-[#14221B] mt-2 tabular-nums">
                  {weather.windSpeedKmh} km/h
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 bg-white border border-[#DCE4DD] rounded-xl p-6 space-y-4">
              <h2 className="font-display text-base font-semibold text-[#14221B]">
                Weather-Based Farming Suggestions
              </h2>
              <p className="text-sm text-[#4F6358] leading-relaxed">
                {weather.farmingAdvisory}
              </p>
              <ul className="space-y-3 pt-2 border-t border-[#EEF3EE]">
                {weather.suggestions.map((tip, idx) => (
                  <li
                    key={idx}
                    className="text-sm text-[#14221B] flex items-start gap-2.5"
                  >
                    <span className="font-mono text-xs text-[#165B3A] mt-0.5 tabular-nums">
                      0{idx + 1}.
                    </span>
                    <span className="text-[#4F6358] leading-relaxed">{tip}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="lg:col-span-5 bg-white border border-[#DCE4DD] rounded-xl p-6">
              <h2 className="font-display text-base font-semibold text-[#14221B] mb-4">
                Recent Saved Weather Logs
              </h2>
              {history.length === 0 ? (
                <p className="text-xs text-[#4F6358]">
                  Weather checks are recorded in PostgreSQL automatically.
                </p>
              ) : (
                <div className="divide-y divide-[#EEF3EE] text-xs">
                  {history.map((h) => (
                    <div
                      key={h.id}
                      className="py-2.5 flex items-center justify-between gap-2"
                    >
                      <div>
                        <p className="font-medium text-[#14221B]">
                          {h.location}
                        </p>
                        <p className="text-[#4F6358]">{h.condition}</p>
                      </div>
                      <div className="text-right font-mono tabular-nums text-[#4F6358]">
                        <p className="text-[#14221B] font-medium">
                          {h.temperatureC}°C · {h.humidityPct}% RH
                        </p>
                        <p>{new Date(h.recordedAt).toLocaleDateString()}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}

export function FarmingAdvisoryView({
  defaultLocation,
}: {
  defaultLocation: string;
}) {
  const [crops, setCrops] = useState<CropRecord[]>([]);
  const [diseases, setDiseases] = useState<DiseaseRecord[]>([]);
  const [selectedCrop, setSelectedCrop] = useState('Tomato');
  const [season, setSeason] = useState('Kharif / Monsoon');
  const [location, setLocation] = useState(defaultLocation || 'Maharashtra');
  const [diseaseContext, setDiseaseContext] = useState('');
  const [generating, setGenerating] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiAdvice, setAiAdvice] = useState<{
    seasonalFocus: string;
    irrigationPlan: string;
    soilCare: string;
    preventiveScouting: string;
    disclaimer: string;
  } | null>(null);

  useEffect(() => {
    fetch('/api/crops')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.crops) setCrops(d.crops);
      })
      .catch(() => {});

    fetch('/api/diseases')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.diseases) setDiseases(d.diseases);
      })
      .catch(() => {});
  }, []);

  const cropRecord = crops.find(
    (c) => c.name.toLowerCase() === selectedCrop.toLowerCase(),
  );
  const cropDiseases = diseases.filter(
    (d) => d.cropName.toLowerCase() === selectedCrop.toLowerCase(),
  );

  const handleGenerateAiAdvisory = async (e: FormEvent) => {
    e.preventDefault();
    setGenerating(true);
    setAiError(null);
    try {
      const res = await authFetch('/api/advisory/generate', {
        method: 'POST',
        body: JSON.stringify({
          cropName: selectedCrop,
          season,
          location,
          diseaseContext,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Could not generate advisory.');
      setAiAdvice(json.advisory);
    } catch (err: unknown) {
      setAiError(
        err instanceof Error ? err.message : 'Unable to generate advisory.',
      );
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#14221B] tracking-tight">
          Smart Farming Advisory
        </h1>
        <p className="text-sm text-[#4F6358] mt-1">
          Compare verified agronomic crop protocols from the database with
          optional AI-generated seasonal care advice.
        </p>
      </div>

      {/* Crop selector tabs */}
      <div className="flex items-center gap-1.5 p-1 bg-[#EEF3EE] rounded-lg overflow-x-auto">
        {crops.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => {
              setSelectedCrop(c.name);
              setAiAdvice(null);
            }}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              selectedCrop === c.name
                ? 'bg-white text-[#14221B] shadow-sm'
                : 'text-[#4F6358] hover:text-[#14221B]'
            }`}
          >
            {c.name}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Verified Agronomic Guidance Column */}
        <div className="lg:col-span-7 bg-white border border-[#DCE4DD] rounded-xl p-6 space-y-5">
          <div className="flex items-center justify-between border-b border-[#EEF3EE] pb-3">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-[#165B3A]" />
              <h2 className="font-display text-lg font-semibold text-[#14221B]">
                Verified Agricultural Recommendations — {selectedCrop}
              </h2>
            </div>
            <span className="text-xs font-medium text-[#165B3A]">
              Curated Database
            </span>
          </div>

          {cropRecord && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs pb-4 border-b border-[#EEF3EE]">
              <div>
                <p className="text-[#4F6358]">Optimal Temperature</p>
                <p className="font-mono tabular-nums font-medium text-[#14221B] mt-0.5">
                  {cropRecord.optimalTempMin}°C – {cropRecord.optimalTempMax}°C
                </p>
              </div>
              <div>
                <p className="text-[#4F6358]">Soil Preference</p>
                <p className="font-medium text-[#14221B] mt-0.5">
                  {cropRecord.soilType}
                </p>
              </div>
              <div>
                <p className="text-[#4F6358]">Water Requirement</p>
                <p className="font-medium text-[#14221B] mt-0.5">
                  {cropRecord.waterRequirement}
                </p>
              </div>
            </div>
          )}

          {cropDiseases.length === 0 ? (
            <p className="text-sm text-[#4F6358]">
              No specific disease protocols cataloged for {selectedCrop} yet.
            </p>
          ) : (
            <div className="space-y-5">
              {cropDiseases.map((d) => (
                <div
                  key={d.id}
                  className="pb-5 border-b border-[#EEF3EE] last:border-b-0 last:pb-0 space-y-2"
                >
                  <p className="text-xs text-[#4F6358]">
                    {d.pathogenType} · Severity: {d.severityLevel}
                  </p>
                  <h3 className="font-display text-base font-semibold text-[#14221B]">
                    {d.name}
                  </h3>
                  <p className="text-xs text-[#4F6358] leading-relaxed">
                    <span className="font-semibold text-[#14221B]">
                      Prevention:{' '}
                    </span>
                    {d.preventionMethods}
                  </p>
                  {d.treatments.map((t) => (
                    <div
                      key={t.id}
                      className="mt-2 p-3.5 rounded-lg bg-[#F7F9F7] border border-[#DCE4DD] text-xs space-y-1.5"
                    >
                      <p className="font-semibold text-[#14221B]">
                        {t.title} ({t.treatmentType})
                      </p>
                      <p className="text-[#4F6358] leading-relaxed">
                        {t.instructions}
                      </p>
                      {t.soilHealthTip && (
                        <p className="text-[#4F6358]">
                          <span className="font-medium text-[#14221B]">
                            Soil Health:{' '}
                          </span>
                          {t.soilHealthTip}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* AI Seasonal Advisory Generator (Clearly Distinguished) */}
        <div className="lg:col-span-5 bg-white border border-[#DCE4DD] rounded-xl p-6 space-y-4">
          <div className="border-b border-[#EEF3EE] pb-3">
            <h2 className="font-display text-lg font-semibold text-[#14221B]">
              AI Seasonal Advisory Assistant
            </h2>
            <p className="text-xs text-[#4F6358] mt-1">
              Generates supplemental seasonal guidance clearly separated from
              verified database protocols. Never prescribes pesticide dosages.
            </p>
          </div>

          <form onSubmit={handleGenerateAiAdvisory} className="space-y-3.5">
            <div>
              <label className="block text-xs font-medium text-[#4F6358] mb-1">
                Growing Season
              </label>
              <select
                value={season}
                onChange={(e) => setSeason(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#F7F9F7] border border-[#DCE4DD] rounded-lg"
              >
                <option value="Kharif / Monsoon">Kharif / Monsoon</option>
                <option value="Rabi / Winter">Rabi / Winter</option>
                <option value="Zaid / Summer">Zaid / Summer</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4F6358] mb-1">
                Region / District
              </label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#F7F9F7] border border-[#DCE4DD] rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4F6358] mb-1">
                Recent Symptom or Concern (Optional)
              </label>
              <input
                type="text"
                value={diseaseContext}
                onChange={(e) => setDiseaseContext(e.target.value)}
                placeholder="e.g. Yellowing lower leaves after rain"
                className="w-full px-3 py-2 text-sm bg-[#F7F9F7] border border-[#DCE4DD] rounded-lg"
              />
            </div>

            <button
              type="submit"
              disabled={generating}
              className="w-full py-2.5 text-sm font-medium text-white bg-[#165B3A] rounded-lg hover:bg-[#11482E] disabled:opacity-60 cursor-pointer"
            >
              {generating
                ? 'Generating Seasonal Guidance...'
                : `Generate Advisory for ${selectedCrop}`}
            </button>
          </form>

          {aiError && (
            <p className="text-xs text-[#B91C1C]" role="alert">
              {aiError}
            </p>
          )}

          {aiAdvice && (
            <div className="pt-4 border-t border-[#DCE4DD] space-y-3 text-xs text-[#4F6358]">
              <p className="font-semibold text-[#B45309]">
                AI-Generated Supplemental Advice (Not a substitute for local KVK
                inspection)
              </p>
              <div>
                <p className="font-semibold text-[#14221B]">Seasonal Focus</p>
                <p className="mt-0.5 leading-relaxed">
                  {aiAdvice.seasonalFocus}
                </p>
              </div>
              <div>
                <p className="font-semibold text-[#14221B]">Irrigation Plan</p>
                <p className="mt-0.5 leading-relaxed">
                  {aiAdvice.irrigationPlan}
                </p>
              </div>
              <div>
                <p className="font-semibold text-[#14221B]">Soil Care</p>
                <p className="mt-0.5 leading-relaxed">{aiAdvice.soilCare}</p>
              </div>
              <div>
                <p className="font-semibold text-[#14221B]">
                  Preventive Scouting
                </p>
                <p className="mt-0.5 leading-relaxed">
                  {aiAdvice.preventiveScouting}
                </p>
              </div>
              <p className="pt-2 border-t border-[#EEF3EE] text-[11px] text-[#78350F]">
                {aiAdvice.disclaimer}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
