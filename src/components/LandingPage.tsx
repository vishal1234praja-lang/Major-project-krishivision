import { useEffect, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CloudRain,
  FileText,
  ScanLine,
  ShieldCheck,
  Sprout,
} from 'lucide-react';
import { APP_IMAGES, type DiseaseRecord } from '../types/krishi';

interface LandingPageProps {
  onSignIn: () => Promise<void>;
  authLoading: boolean;
  authError: string | null;
  isAuthenticated: boolean;
  onEnterWorkspace: () => void;
}

export function LandingPage({
  onSignIn,
  authLoading,
  authError,
  isAuthenticated,
  onEnterWorkspace,
}: LandingPageProps) {
  const [stats, setStats] = useState({
    supportedCrops: 8,
    catalogedDiseases: 11,
    verifiedProtocols: 12,
  });
  const [previewDiseases, setPreviewDiseases] = useState<DiseaseRecord[]>([]);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    fetch('/api/public/stats')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data) setStats(data);
      })
      .catch(() => {});

    fetch('/api/diseases')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.diseases) setPreviewDiseases(data.diseases);
      })
      .catch(() => {});
  }, []);

  const filteredDiseases = previewDiseases
    .filter((d) => {
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        d.name.toLowerCase().includes(q) ||
        d.cropName.toLowerCase().includes(q) ||
        d.symptoms.toLowerCase().includes(q)
      );
    })
    .slice(0, 6);

  return (
    <div className="min-h-screen bg-[#F7F9F7] text-[#14221B]">
      {/* Strict 3-zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-[#F7F9F7]/95 backdrop-blur border-b border-[#DCE4DD]">
        <div className="max-w-[1200px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="font-display text-xl font-bold tracking-tight text-[#14221B] whitespace-nowrap shrink-0"
          >
            KrishiVision
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#4F6358]">
            <a
              href="#capabilities"
              className="hover:text-[#14221B] transition-colors whitespace-nowrap shrink-0"
            >
              Capabilities
            </a>
            <a
              href="#workflow"
              className="hover:text-[#14221B] transition-colors whitespace-nowrap shrink-0"
            >
              How It Works
            </a>
            <a
              href="#catalog"
              className="hover:text-[#14221B] transition-colors whitespace-nowrap shrink-0"
            >
              Disease Library
            </a>
            <a
              href="#safety"
              className="hover:text-[#14221B] transition-colors whitespace-nowrap shrink-0"
            >
              Agronomy Standards
            </a>
          </nav>

          <div className="shrink-0">
            {isAuthenticated ? (
              <button
                type="button"
                onClick={onEnterWorkspace}
                className="px-4 py-2 text-sm font-medium text-white bg-[#165B3A] rounded-lg hover:bg-[#11482E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Open Workspace
              </button>
            ) : (
              <button
                type="button"
                onClick={onSignIn}
                disabled={authLoading}
                className="px-4 py-2 text-sm font-medium text-white bg-[#165B3A] rounded-lg hover:bg-[#11482E] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {authLoading ? 'Signing in...' : 'Sign In'}
              </button>
            )}
          </div>
        </div>
      </header>

      <main id="top">
        {/* Hero Section: Balanced 2-column split */}
        <section className="max-w-[1200px] mx-auto px-6 pt-12 pb-16 lg:pt-16 lg:pb-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-sm font-medium text-[#165B3A] mb-3">
                Crop Pathology Diagnostics · Field Advisory Platform
              </p>
              <h1
                className="font-display font-bold tracking-tight text-[#14221B] leading-[1.08] mb-5"
                style={{ fontSize: 'clamp(2.25rem, 4vw, 3.5rem)' }}
              >
                Detect crop leaf diseases early and protect every harvest
              </h1>
              <p className="text-base text-[#4F6358] leading-relaxed max-w-xl mb-8">
                Upload a leaf photograph to screen for fungal blights, rusts, and
                bacterial spots. KrishiVision pairs multimodal AI leaf analysis
                with a verified PostgreSQL agronomy database, field weather
                guidance, and downloadable PDF crop reports.
              </p>

              <div className="flex flex-wrap items-center gap-4">
                {isAuthenticated ? (
                  <button
                    type="button"
                    onClick={onEnterWorkspace}
                    className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#165B3A] rounded-lg hover:bg-[#11482E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Go to Farmer Dashboard
                    <ArrowRight className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={onSignIn}
                    disabled={authLoading}
                    className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#165B3A] rounded-lg hover:bg-[#11482E] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {authLoading
                      ? 'Connecting Google Account...'
                      : 'Sign In with Google to Start Scanning'}
                    <ArrowRight className="w-4 h-4" />
                  </button>
                )}

                <a
                  href="#catalog"
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium text-[#14221B] bg-white border border-[#DCE4DD] rounded-lg hover:bg-[#EEF3EE] transition-colors whitespace-nowrap shrink-0"
                >
                  Browse Disease Library
                </a>
              </div>

              {authError && (
                <p className="mt-4 text-sm text-[#B91C1C]" role="alert">
                  {authError}
                </p>
              )}

              <p className="mt-6 text-xs text-[#4F6358]">
                Includes Farmer & Administrator role workspaces · Safe Integrated
                Pest Management (IPM) protocols · No unverified pesticide dosages
              </p>
            </div>

            <div className="lg:col-span-6">
              <div className="relative h-full min-h-[320px] rounded-xl overflow-hidden border border-[#DCE4DD] bg-[#E3EBE4]">
                <img
                  src={APP_IMAGES.heroField}
                  alt="Indian farmer inspecting green crop leaves in morning sunlight"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0D1F16]/85 via-[#0D1F16]/40 to-transparent p-6">
                  <p className="text-xs font-mono text-[#D5E8DC] tabular-nums">
                    Field Scouting · Tomato, Rice, Potato, Wheat, Maize, Cotton
                  </p>
                  <p className="text-sm font-medium text-white mt-1">
                    Instant visual leaf screening paired with curated regional
                    prevention protocols
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Full-width 4-column quantitative proof strip */}
          <div className="mt-12 pt-8 border-t border-[#DCE4DD] grid grid-cols-2 lg:grid-cols-4 gap-6">
            <div>
              <p className="font-mono text-3xl font-semibold text-[#14221B] tabular-nums">
                {stats.supportedCrops}
              </p>
              <p className="text-sm text-[#4F6358] mt-1">
                Major crops in relational catalog
              </p>
            </div>
            <div>
              <p className="font-mono text-3xl font-semibold text-[#14221B] tabular-nums">
                {stats.catalogedDiseases}
              </p>
              <p className="text-sm text-[#4F6358] mt-1">
                Documented foliar diseases
              </p>
            </div>
            <div>
              <p className="font-mono text-3xl font-semibold text-[#14221B] tabular-nums">
                {stats.verifiedProtocols}
              </p>
              <p className="text-sm text-[#4F6358] mt-1">
                Verified safe IPM protocols
              </p>
            </div>
            <div>
              <p className="font-mono text-3xl font-semibold text-[#14221B] tabular-nums">
                8 Tables
              </p>
              <p className="text-sm text-[#4F6358] mt-1">
                Normalized PostgreSQL schema
              </p>
            </div>
          </div>
        </section>

        {/* Core Capabilities: Asymmetric Bento Grid */}
        <section
          id="capabilities"
          className="border-t border-[#DCE4DD] bg-white py-16 lg:py-20"
        >
          <div className="max-w-[1200px] mx-auto px-6">
            <div className="max-w-2xl mb-12">
              <h2 className="font-display text-3xl font-bold text-[#14221B] tracking-tight">
                Built for practical field diagnostics and long-term crop records
              </h2>
              <p className="text-base text-[#4F6358] mt-3 leading-relaxed">
                Every scan links directly to your field plots, weather context,
                and verified treatment records—giving both farmers and
                agricultural administrators a reliable system of record.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Marquee Capability 1 */}
              <div className="lg:col-span-7 bg-[#F7F9F7] border border-[#DCE4DD] rounded-xl overflow-hidden grid grid-cols-1 md:grid-cols-2">
                <div className="p-6 flex flex-col justify-between">
                  <div>
                    <div className="w-10 h-10 rounded-lg bg-[#E4F0E8] text-[#165B3A] flex items-center justify-center mb-4">
                      <ScanLine className="w-5 h-5" />
                    </div>
                    <h3 className="font-display text-xl font-semibold text-[#14221B]">
                      AI Leaf Pathology Screening
                    </h3>
                    <p className="text-sm text-[#4F6358] mt-2 leading-relaxed">
                      Preprocesses uploaded leaf photos for focus, lighting, and
                      foliage clarity before analyzing lesions, severity, and
                      confidence percentages.
                    </p>
                  </div>
                  <p className="text-xs text-[#4F6358] mt-6">
                    Rejects blurry or non-leaf photos · Flags low-confidence
                    results honestly
                  </p>
                </div>
                <div className="min-h-[220px] bg-[#E3EBE4]">
                  <img
                    src={APP_IMAGES.tomatoBlight}
                    alt="Macro leaf photograph showing concentric brown target spots of tomato early blight"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>

              {/* Capability 2 */}
              <div className="lg:col-span-5 bg-[#F7F9F7] border border-[#DCE4DD] rounded-xl p-6 flex flex-col justify-between">
                <div>
                  <div className="w-10 h-10 rounded-lg bg-[#E4F0E8] text-[#165B3A] flex items-center justify-center mb-4">
                    <CloudRain className="w-5 h-5" />
                  </div>
                  <h3 className="font-display text-xl font-semibold text-[#14221B]">
                    Weather-Linked Disease Risk
                  </h3>
                  <p className="text-sm text-[#4F6358] mt-2 leading-relaxed">
                    Combines local temperature, relative humidity, rainfall
                    probability, and wind speed into actionable irrigation and
                    canopy disease advisories.
                  </p>
                </div>
                <p className="text-xs text-[#4F6358] mt-6">
                  Supports OpenWeatherMap & Open-Meteo feeds with transparent
                  fallback labelling
                </p>
              </div>

              {/* Capability 3 */}
              <div className="lg:col-span-5 bg-[#F7F9F7] border border-[#DCE4DD] rounded-xl p-6 flex flex-col justify-between">
                <div>
                  <div className="w-10 h-10 rounded-lg bg-[#E4F0E8] text-[#165B3A] flex items-center justify-center mb-4">
                    <FileText className="w-5 h-5" />
                  </div>
                  <h3 className="font-display text-xl font-semibold text-[#14221B]">
                    Plot History & PDF Reports
                  </h3>
                  <p className="text-sm text-[#4F6358] mt-2 leading-relaxed">
                    Track sowing dates, varieties, and field acreage across
                    seasons. Export formatted PDF pathology reports for
                    agricultural extension consultations.
                  </p>
                </div>
                <p className="text-xs text-[#4F6358] mt-6">
                  Interactive Chart.js trends · Searchable history · Full Admin
                  oversight
                </p>
              </div>

              {/* Marquee Capability 4 */}
              <div className="lg:col-span-7 bg-[#F7F9F7] border border-[#DCE4DD] rounded-xl overflow-hidden grid grid-cols-1 md:grid-cols-2">
                <div className="p-6 flex flex-col justify-between">
                  <div>
                    <div className="w-10 h-10 rounded-lg bg-[#E4F0E8] text-[#165B3A] flex items-center justify-center mb-4">
                      <ShieldCheck className="w-5 h-5" />
                    </div>
                    <h3 className="font-display text-xl font-semibold text-[#14221B]">
                      Verified vs. AI Guidance
                    </h3>
                    <p className="text-sm text-[#4F6358] mt-2 leading-relaxed">
                      Every result clearly distinguishes verified cultural and
                      biological protocols stored by administrators from
                      supplemental AI observations.
                    </p>
                  </div>
                  <p className="text-xs text-[#4F6358] mt-6">
                    Prioritizes crop safety, irrigation discipline, and soil
                    health
                  </p>
                </div>
                <div className="min-h-[220px] bg-[#E3EBE4]">
                  <img
                    src={APP_IMAGES.smartAdvisory}
                    alt="Agronomist examining green greenhouse foliage in natural light"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* How It Works: Editorial numbered process */}
        <section id="workflow" className="py-16 lg:py-20">
          <div className="max-w-[1200px] mx-auto px-6">
            <div className="max-w-2xl mb-12">
              <h2 className="font-display text-3xl font-bold text-[#14221B] tracking-tight">
                How leaf disease screening works
              </h2>
              <p className="text-base text-[#4F6358] mt-3">
                Four structured steps from field photograph to documented
                agronomy report.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
              {[
                {
                  num: '01.',
                  title: 'Capture & Upload Leaf',
                  desc: 'Upload a JPEG, PNG, or WebP leaf photo from your field or test with a curated botanical reference specimen.',
                },
                {
                  num: '02.',
                  title: 'Quality & Focus Check',
                  desc: 'Client-side preprocessing inspects resolution, sharpness, brightness, and foliage coverage while the server validates file signatures.',
                },
                {
                  num: '03.',
                  title: 'AI Vision + DB Match',
                  desc: 'Multimodal vision screens visible lesions and cross-references the normalized disease and treatment catalog in PostgreSQL.',
                },
                {
                  num: '04.',
                  title: 'Advisory & PDF Record',
                  desc: 'Review severity, verified IPM guidance, and prevention steps, then save to your plot history or download a PDF report.',
                },
              ].map((step) => (
                <div
                  key={step.num}
                  className="pt-5 border-t border-[#DCE4DD]"
                >
                  <p className="font-mono text-sm font-semibold text-[#165B3A] tabular-nums">
                    {step.num}
                  </p>
                  <h3 className="font-display text-lg font-semibold text-[#14221B] mt-2">
                    {step.title}
                  </h3>
                  <p className="text-sm text-[#4F6358] mt-2 leading-relaxed">
                    {step.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Public Searchable Disease Library Preview */}
        <section
          id="catalog"
          className="border-t border-[#DCE4DD] bg-white py-16 lg:py-20"
        >
          <div className="max-w-[1200px] mx-auto px-6">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
              <div>
                <h2 className="font-display text-3xl font-bold text-[#14221B] tracking-tight">
                  Verified Disease Knowledge Base
                </h2>
                <p className="text-base text-[#4F6358] mt-2">
                  Explore crop diseases stored in the live database before
                  signing in.
                </p>
              </div>
              <div className="w-full md:w-80">
                <label htmlFor="landing-disease-search" className="sr-only">
                  Search crops or diseases
                </label>
                <input
                  id="landing-disease-search"
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search crop, disease, or symptom..."
                  className="w-full px-3.5 py-2.5 text-sm bg-[#F7F9F7] border border-[#DCE4DD] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#165B3A]/30 focus:border-[#165B3A]"
                />
              </div>
            </div>

            {filteredDiseases.length === 0 ? (
              <div className="py-12 text-center border border-[#DCE4DD] rounded-xl bg-[#F7F9F7]">
                <p className="text-sm text-[#4F6358]">
                  No diseases match "{searchQuery}". Try searching for Tomato,
                  Rice, Blight, or Rust.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredDiseases.map((disease) => (
                  <article
                    key={disease.id}
                    className="p-5 rounded-xl border border-[#DCE4DD] bg-[#F7F9F7] flex flex-col justify-between"
                  >
                    <div>
                      <p className="text-xs text-[#4F6358]">
                        {disease.cropName} · {disease.pathogenType} · Severity:{' '}
                        <span
                          className={
                            disease.severityLevel === 'Critical' ||
                            disease.severityLevel === 'High'
                              ? 'text-[#B91C1C] font-medium'
                              : 'text-[#B45309] font-medium'
                          }
                        >
                          {disease.severityLevel}
                        </span>
                      </p>
                      <h3 className="font-display text-lg font-semibold text-[#14221B] mt-1.5">
                        {disease.name}
                      </h3>
                      {disease.scientificName && (
                        <p className="text-xs italic text-[#4F6358] mt-0.5">
                          {disease.scientificName}
                        </p>
                      )}
                      <p className="text-sm text-[#4F6358] mt-3 leading-relaxed line-clamp-3">
                        {disease.symptoms}
                      </p>
                    </div>
                    <div className="mt-4 pt-3 border-t border-[#DCE4DD] flex items-center justify-between text-xs text-[#4F6358]">
                      <span>
                        {disease.treatments.length} verified protocol
                        {disease.treatments.length === 1 ? '' : 's'}
                      </span>
                      <button
                        type="button"
                        onClick={isAuthenticated ? onEnterWorkspace : onSignIn}
                        className="font-medium text-[#165B3A] hover:underline cursor-pointer"
                      >
                        Full treatment plan
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Agronomy Standards & Final CTA */}
        <section id="safety" className="py-16 lg:py-20">
          <div className="max-w-[1200px] mx-auto px-6">
            <div className="rounded-xl border border-[#DCE4DD] bg-white p-8 lg:p-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
              <div className="max-w-2xl">
                <div className="flex items-center gap-2 text-sm font-medium text-[#165B3A] mb-2">
                  <Sprout className="w-4 h-4" />
                  <span>Responsible Agricultural AI</span>
                </div>
                <h2 className="font-display text-2xl lg:text-3xl font-bold text-[#14221B] tracking-tight">
                  Safe treatment advice without unverified chemical dosages
                </h2>
                <p className="text-sm lg:text-base text-[#4F6358] mt-3 leading-relaxed">
                  KrishiVision separates verified cultural, sanitation,
                  irrigation, and biological management plans from AI visual
                  screenings. When severe outbreaks or low-confidence leaf scans
                  occur, the platform explicitly recommends verification with
                  your local Krishi Vigyan Kendra or agricultural officer.
                </p>
              </div>
              <div className="shrink-0">
                <button
                  type="button"
                  onClick={isAuthenticated ? onEnterWorkspace : onSignIn}
                  disabled={authLoading}
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#165B3A] rounded-lg hover:bg-[#11482E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <BookOpen className="w-4 h-4" />
                  {isAuthenticated ? 'Enter Dashboard' : 'Start Free Farm Account'}
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#DCE4DD] bg-white py-8">
        <div className="max-w-[1200px] mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#4F6358]">
          <p className="font-display font-semibold text-sm text-[#14221B]">
            KrishiVision
          </p>
          <p>
            AI Crop Disease Detection & Smart Farming Advisory Platform ·
            PostgreSQL + Express + React + Gemini Vision
          </p>
        </div>
      </footer>
    </div>
  );
}
