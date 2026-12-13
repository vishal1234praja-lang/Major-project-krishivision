import { useEffect, useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  RefreshCw,
  ScanLine,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import { authFetch } from '../lib/firebase';
import {
  APP_IMAGES,
  type AnalysisResponse,
  type CropRecord,
  type UserCropRecord,
} from '../types/krishi';
import {
  inspectLeafImageQuality,
  type ImageQualityMetrics,
} from '../utils/imageQuality';
import { downloadDetectionPdfReport } from '../utils/pdfReport';

interface DiseaseDetectorProps {
  farmerName: string;
  onScanCompleted?: () => void;
}

const SAMPLE_OPTIONS = [
  {
    key: 'tomato_blight',
    crop: 'Tomato',
    title: 'Tomato Leaf — Spotted Specimen',
    subtitle: 'Visible brown target rings',
    imageUrl: APP_IMAGES.tomatoBlight,
  },
  {
    key: 'healthy_tomato',
    crop: 'Tomato',
    title: 'Tomato Leaf — Healthy Foliage',
    subtitle: 'Vigorous green blade with dew',
    imageUrl: APP_IMAGES.healthyTomato,
  },
  {
    key: 'rice_blast',
    crop: 'Rice',
    title: 'Rice Leaf — Lesion Specimen',
    subtitle: 'Spindle-shaped gray lesions',
    imageUrl: APP_IMAGES.riceBlast,
  },
];

export function DiseaseDetector({
  farmerName,
  onScanCompleted,
}: DiseaseDetectorProps) {
  const [crops, setCrops] = useState<CropRecord[]>([]);
  const [userCrops, setUserCrops] = useState<UserCropRecord[]>([]);
  const [selectedCropName, setSelectedCropName] = useState('');
  const [selectedUserCropId, setSelectedUserCropId] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [sampleKey, setSampleKey] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [quality, setQuality] = useState<ImageQualityMetrics | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AnalysisResponse | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetch('/api/crops')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.crops) setCrops(d.crops);
      })
      .catch(() => {});

    authFetch('/api/user-crops')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.crops) setUserCrops(d.crops);
      })
      .catch(() => {});
  }, []);

  const handleSelectedFile = async (chosen: File) => {
    setError(null);
    setResult(null);

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(chosen.type)) {
      setError('Unsupported format. Please upload a JPEG, PNG, or WebP leaf image.');
      return;
    }
    if (chosen.size > 8 * 1024 * 1024) {
      setError('Image exceeds the 8 MB upload limit. Please choose a smaller photo.');
      return;
    }

    const objectUrl = URL.createObjectURL(chosen);
    setFile(chosen);
    setSampleKey(null);
    setPreviewUrl(objectUrl);

    const metrics = await inspectLeafImageQuality(objectUrl);
    setQuality(metrics);
  };

  const onFileInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    const chosen = e.target.files?.[0];
    if (chosen) void handleSelectedFile(chosen);
  };

  const onDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const chosen = e.dataTransfer.files?.[0];
    if (chosen) void handleSelectedFile(chosen);
  };

  const chooseSampleSpecimen = async (key: string, imageUrl: string, crop: string) => {
    setError(null);
    setResult(null);
    setFile(null);
    setSampleKey(key);
    setSelectedCropName(crop);
    setPreviewUrl(imageUrl);

    const metrics = await inspectLeafImageQuality(imageUrl);
    setQuality(metrics);
  };

  const handleAnalyze = async () => {
    if (!file && !sampleKey) {
      setError('Please upload a leaf image or choose a reference specimen first.');
      return;
    }
    setAnalyzing(true);
    setError(null);

    try {
      const formData = new FormData();
      if (file) {
        formData.append('image', file);
      } else if (sampleKey) {
        formData.append('sampleSpecimen', sampleKey);
      }
      if (selectedCropName) {
        formData.append('cropName', selectedCropName);
      }
      if (selectedUserCropId) {
        formData.append('userCropId', selectedUserCropId);
      }
      if (quality) {
        formData.append(
          'qualityNote',
          `Pre-scan quality: ${quality.verdict} (Sharpness ${quality.sharpnessScore}/100, Brightness ${quality.brightnessScore}/100, Foliage ${quality.greenFoliageRatio}%)`,
        );
      }

      const res = await authFetch('/api/detections/analyze', {
        method: 'POST',
        body: formData,
      });

      const payload = await res.json();
      if (!res.ok) {
        throw new Error(
          payload.error || 'Could not complete disease screening.',
        );
      }

      setResult(payload as AnalysisResponse);
      onScanCompleted?.();
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : 'An unexpected error occurred during analysis.',
      );
    } finally {
      setAnalyzing(false);
    }
  };

  const resetScanner = () => {
    setFile(null);
    setSampleKey(null);
    setPreviewUrl(null);
    setQuality(null);
    setResult(null);
    setError(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  // Dedicated Detection Result View once analyzed
  if (result) {
    const { detection, verifiedDisease, verifiedProtocols, aiSupplemental } = result;
    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs text-[#4F6358] font-mono tabular-nums">
              Detection Report #{detection.id} ·{' '}
              {new Date(detection.createdAt).toLocaleString()}
            </p>
            <h1 className="font-display text-2xl font-bold text-[#14221B] mt-1">
              {detection.cropName} — {detection.predictedDisease}
            </h1>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => downloadDetectionPdfReport(detection, farmerName)}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-[#14221B] bg-white border border-[#DCE4DD] rounded-lg hover:bg-[#EEF3EE] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-4 h-4 text-[#165B3A]" />
              Download PDF Report
            </button>
            <button
              type="button"
              onClick={resetScanner}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#165B3A] rounded-lg hover:bg-[#11482E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              Scan Another Leaf
            </button>
          </div>
        </div>

        {/* Low confidence warning banner when applicable */}
        {aiSupplemental.lowConfidence && (
          <div className="p-4 rounded-xl border border-[#F59E0B] bg-[#FFFBEB] flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-[#B45309] shrink-0 mt-0.5" />
            <div className="text-sm text-[#78350F]">
              <p className="font-semibold">
                Low Visual Confidence ({detection.confidenceScore.toFixed(1)}%)
              </p>
              <p className="mt-0.5">
                Symptoms in this photo are ambiguous. Please capture a closer
                in-focus leaf photograph in bright natural daylight and consult
                a local agricultural extension officer before applying
                treatments.
              </p>
            </div>
          </div>
        )}

        {/* Primary Diagnosis Overview */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-5 bg-white border border-[#DCE4DD] rounded-xl overflow-hidden flex flex-col">
            <div className="aspect-[4/3] bg-[#EEF3EE] overflow-hidden">
              <img
                src={detection.imagePath}
                alt={`Scanned ${detection.cropName} leaf`}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-5 grid grid-cols-3 gap-4 border-t border-[#DCE4DD]">
              <div>
                <p className="text-xs text-[#4F6358]">Status</p>
                <p
                  className={`text-sm font-semibold mt-1 ${
                    detection.isHealthy ? 'text-[#15803D]' : 'text-[#B91C1C]'
                  }`}
                >
                  {detection.isHealthy ? 'Healthy' : 'Diseased'}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#4F6358]">Confidence</p>
                <p className="font-mono text-sm font-semibold text-[#14221B] mt-1 tabular-nums">
                  {detection.confidenceScore.toFixed(1)}%
                </p>
              </div>
              <div>
                <p className="text-xs text-[#4F6358]">Severity</p>
                <p className="text-sm font-semibold text-[#14221B] mt-1">
                  {detection.severity}
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 bg-white border border-[#DCE4DD] rounded-xl p-6 flex flex-col justify-between space-y-5">
            <div>
              <div className="flex items-center gap-2 text-sm font-medium text-[#165B3A]">
                {detection.isHealthy ? (
                  <CheckCircle2 className="w-4 h-4" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-[#B91C1C]" />
                )}
                <span>{detection.advisorySource}</span>
              </div>

              <h2 className="font-display text-xl font-semibold text-[#14221B] mt-2">
                Pathology Summary
              </h2>
              <p className="text-sm text-[#4F6358] mt-2 leading-relaxed">
                {detection.aiSummary}
              </p>
              {verifiedDisease?.scientificName && (
                <p className="text-xs text-[#4F6358] mt-2">
                  Causal Pathogen:{' '}
                  <span className="italic text-[#14221B]">
                    {verifiedDisease.scientificName}
                  </span>{' '}
                  · {verifiedDisease.pathogenType}
                </p>
              )}
            </div>

            <div className="pt-4 border-t border-[#EEF3EE]">
              <h3 className="text-sm font-semibold text-[#14221B]">
                Observed Leaf Symptoms
              </h3>
              <p className="text-sm text-[#4F6358] mt-1.5 leading-relaxed">
                {detection.visibleSymptoms}
              </p>
            </div>

            <div className="pt-4 border-t border-[#EEF3EE]">
              <h3 className="text-sm font-semibold text-[#14221B]">
                Prevention Methods
              </h3>
              <p className="text-sm text-[#4F6358] mt-1.5 leading-relaxed">
                {detection.preventionMethods}
              </p>
            </div>
          </div>
        </div>

        {/* Distinct Verified Agricultural Guidance vs AI Supplemental Advisory */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-white border border-[#DCE4DD] rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#EEF3EE] pb-3">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-[#165B3A]" />
                <h2 className="font-display text-lg font-semibold text-[#14221B]">
                  Verified Agricultural Recommendations
                </h2>
              </div>
              <span className="text-xs font-medium text-[#165B3A]">
                KrishiVision Agronomy DB
              </span>
            </div>

            {verifiedProtocols.length > 0 ? (
              <div className="space-y-5">
                {verifiedProtocols.map((protocol) => (
                  <div
                    key={protocol.id}
                    className="pb-4 border-b border-[#EEF3EE] last:border-b-0 last:pb-0"
                  >
                    <p className="text-xs text-[#4F6358]">
                      {protocol.treatmentType}
                    </p>
                    <h3 className="text-sm font-semibold text-[#14221B] mt-0.5">
                      {protocol.title}
                    </h3>
                    <p className="text-sm text-[#4F6358] mt-1.5 leading-relaxed">
                      {protocol.instructions}
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-3 text-xs text-[#4F6358]">
                      {protocol.irrigationAdvice && (
                        <div>
                          <span className="font-semibold text-[#14221B]">
                            Irrigation:{' '}
                          </span>
                          {protocol.irrigationAdvice}
                        </div>
                      )}
                      {protocol.soilHealthTip && (
                        <div>
                          <span className="font-semibold text-[#14221B]">
                            Soil Health:{' '}
                          </span>
                          {protocol.soilHealthTip}
                        </div>
                      )}
                    </div>
                    {protocol.safetyNote && (
                      <p className="mt-2.5 text-xs text-[#78350F]">
                        Safety note: {protocol.safetyNote}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-[#4F6358] leading-relaxed">
                {detection.recommendedTreatment}
              </p>
            )}
          </div>

          <div className="lg:col-span-5 bg-white border border-[#DCE4DD] rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#EEF3EE] pb-3">
              <h2 className="font-display text-lg font-semibold text-[#14221B]">
                AI-Generated Field Suggestions
              </h2>
              <span className="text-xs text-[#4F6358]">
                Verify with Extension Officer
              </span>
            </div>

            <div className="space-y-4 text-sm text-[#4F6358]">
              <div>
                <p className="text-xs font-semibold text-[#14221B]">
                  Care Guidance
                </p>
                <p className="mt-1 leading-relaxed">{aiSupplemental.advice}</p>
              </div>
              <div className="pt-3 border-t border-[#EEF3EE]">
                <p className="text-xs font-semibold text-[#14221B]">
                  Irrigation Suggestion
                </p>
                <p className="mt-1 leading-relaxed">
                  {aiSupplemental.irrigationSuggestion}
                </p>
              </div>
              <div className="pt-3 border-t border-[#EEF3EE]">
                <p className="text-xs font-semibold text-[#14221B]">
                  Soil Health Tip
                </p>
                <p className="mt-1 leading-relaxed">
                  {aiSupplemental.soilHealthTip}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#14221B] tracking-tight">
          AI Crop Disease Detection
        </h1>
        <p className="text-sm text-[#4F6358] mt-1">
          Upload a clear daylight photograph of a crop leaf for multimodal AI
          pathology screening and verified treatment guidance.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Upload & Preview Column */}
        <div className="lg:col-span-7 bg-white border border-[#DCE4DD] rounded-xl p-6 space-y-5">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={onDrop}
            className={`rounded-xl border-2 border-dashed p-6 text-center transition-colors ${
              isDragging
                ? 'border-[#165B3A] bg-[#EEF3EE]'
                : 'border-[#DCE4DD] bg-[#F7F9F7]'
            }`}
          >
            {previewUrl ? (
              <div className="space-y-4">
                <div className="max-h-72 rounded-lg overflow-hidden border border-[#DCE4DD] bg-white mx-auto">
                  <img
                    src={previewUrl}
                    alt="Uploaded crop leaf preview"
                    referrerPolicy="no-referrer"
                    className="w-full max-h-72 object-contain mx-auto"
                  />
                </div>
                <div className="flex items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="px-3.5 py-2 text-xs font-medium text-[#14221B] bg-white border border-[#DCE4DD] rounded-lg hover:bg-[#EEF3EE] cursor-pointer"
                  >
                    Replace Photo
                  </button>
                  <button
                    type="button"
                    onClick={resetScanner}
                    className="px-3.5 py-2 text-xs font-medium text-[#4F6358] hover:text-[#14221B] cursor-pointer"
                  >
                    Clear
                  </button>
                </div>
              </div>
            ) : (
              <div className="py-8">
                <div className="w-12 h-12 rounded-xl bg-[#E4F0E8] text-[#165B3A] flex items-center justify-center mx-auto mb-3">
                  <Upload className="w-6 h-6" />
                </div>
                <p className="text-sm font-medium text-[#14221B]">
                  Drag and drop a leaf photo here, or browse your device
                </p>
                <p className="text-xs text-[#4F6358] mt-1">
                  JPEG, PNG, or WebP up to 8 MB · Natural daylight recommended
                </p>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="mt-4 px-4 py-2 text-sm font-medium text-white bg-[#165B3A] rounded-lg hover:bg-[#11482E] transition-colors cursor-pointer"
                >
                  Choose Leaf Photograph
                </button>
              </div>
            )}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={onFileInputChange}
              className="hidden"
            />
          </div>

          {/* Client-side Preprocessing Quality Metrics */}
          {quality && (
            <div className="p-4 rounded-xl bg-[#F7F9F7] border border-[#DCE4DD] space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#14221B]">
                  Image Preprocessing Check
                </span>
                <span
                  className={`font-medium ${
                    quality.verdict === 'Good'
                      ? 'text-[#15803D]'
                      : quality.verdict === 'Fair'
                        ? 'text-[#B45309]'
                        : 'text-[#B91C1C]'
                  }`}
                >
                  Quality: {quality.verdict}
                </span>
              </div>
              <div className="grid grid-cols-4 gap-3 text-xs font-mono tabular-nums text-[#4F6358]">
                <div>
                  <span className="block text-[11px] font-sans">Resolution</span>
                  <span className="text-[#14221B] font-medium">
                    {quality.width}×{quality.height}
                  </span>
                </div>
                <div>
                  <span className="block text-[11px] font-sans">Sharpness</span>
                  <span className="text-[#14221B] font-medium">
                    {quality.sharpnessScore}/100
                  </span>
                </div>
                <div>
                  <span className="block text-[11px] font-sans">Brightness</span>
                  <span className="text-[#14221B] font-medium">
                    {quality.brightnessScore}%
                  </span>
                </div>
                <div>
                  <span className="block text-[11px] font-sans">Foliage</span>
                  <span className="text-[#14221B] font-medium">
                    {quality.greenFoliageRatio}%
                  </span>
                </div>
              </div>
              <p className="text-xs text-[#4F6358]">{quality.notes.join(' ')}</p>
            </div>
          )}

          {/* Optional Crop & Field Plot Linking */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="crop-select"
                className="block text-xs font-medium text-[#4F6358] mb-1.5"
              >
                Crop Type (Optional — Auto-Detected if Blank)
              </label>
              <select
                id="crop-select"
                value={selectedCropName}
                onChange={(e) => setSelectedCropName(e.target.value)}
                className="w-full px-3 py-2.5 text-sm bg-white border border-[#DCE4DD] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#165B3A]/30 focus:border-[#165B3A]"
              >
                <option value="">Auto-detect crop from leaf</option>
                {crops.map((c) => (
                  <option key={c.id} value={c.name}>
                    {c.name} ({c.category})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="plot-select"
                className="block text-xs font-medium text-[#4F6358] mb-1.5"
              >
                Link to My Crop Plot (Optional)
              </label>
              <select
                id="plot-select"
                value={selectedUserCropId}
                onChange={(e) => setSelectedUserCropId(e.target.value)}
                className="w-full px-3 py-2.5 text-sm bg-white border border-[#DCE4DD] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#165B3A]/30 focus:border-[#165B3A]"
              >
                <option value="">Not linked to a plot</option>
                {userCrops.map((uc) => (
                  <option key={uc.id} value={uc.id}>
                    {uc.cropName} — {uc.variety} ({uc.fieldSizeAcres} ac)
                  </option>
                ))}
              </select>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="p-3.5 rounded-lg border border-[#FCA5A5] bg-[#FEF2F2] text-sm text-[#B91C1C]"
            >
              {error}
            </div>
          )}

          <button
            type="button"
            disabled={analyzing || (!file && !sampleKey)}
            onClick={handleAnalyze}
            className="w-full py-3 px-4 inline-flex items-center justify-center gap-2 text-sm font-semibold text-white bg-[#165B3A] rounded-lg hover:bg-[#11482E] disabled:opacity-50 transition-colors cursor-pointer"
          >
            <ScanLine className="w-4 h-4" />
            {analyzing
              ? 'Analyzing Leaf Image with AI Vision...'
              : 'Analyze Crop Leaf'}
          </button>
        </div>

        {/* Curated Reference Leaf Specimens & Photo Guidelines */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white border border-[#DCE4DD] rounded-xl p-6 space-y-4">
            <div>
              <h2 className="font-display text-base font-semibold text-[#14221B]">
                Test with Curated Leaf Specimens
              </h2>
              <p className="text-xs text-[#4F6358] mt-1">
                Select any botanical photograph below to run a live end-to-end
                AI pathology diagnosis and database lookup.
              </p>
            </div>

            <div className="space-y-3">
              {SAMPLE_OPTIONS.map((item) => {
                const active = sampleKey === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() =>
                      chooseSampleSpecimen(item.key, item.imageUrl, item.crop)
                    }
                    className={`w-full p-3 rounded-lg border text-left flex items-center gap-3.5 transition-colors cursor-pointer ${
                      active
                        ? 'border-[#165B3A] bg-[#EEF3EE]'
                        : 'border-[#DCE4DD] bg-[#F7F9F7] hover:bg-[#EEF3EE]/60'
                    }`}
                  >
                    <img
                      src={item.imageUrl}
                      alt={item.title}
                      referrerPolicy="no-referrer"
                      className="w-16 h-12 rounded-md object-cover shrink-0 border border-[#DCE4DD]"
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#14221B] truncate">
                        {item.title}
                      </p>
                      <p className="text-xs text-[#4F6358] truncate">
                        {item.crop} · {item.subtitle}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="bg-white border border-[#DCE4DD] rounded-xl p-6">
            <h2 className="font-display text-base font-semibold text-[#14221B]">
              Photo Capture Guidelines
            </h2>
            <ul className="mt-3 space-y-2.5 text-xs text-[#4F6358] leading-relaxed">
              <li>
                01. Hold the camera 15–25 cm from a single representative leaf
                showing clear spots or discoloration.
              </li>
              <li>
                02. Photograph in diffused daylight—avoid harsh noon glare or
                dark shadows.
              </li>
              <li>
                03. Non-plant photos or severely blurred images are
                automatically flagged and rejected.
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
