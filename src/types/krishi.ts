export interface AppUser {
  id: number;
  uid: string;
  email: string;
  fullName: string;
  role: 'farmer' | 'admin';
  phone: string | null;
  location: string | null;
  farmSizeAcres: number | null;
  isActive: boolean;
  createdAt: string;
}

export interface CropRecord {
  id: number;
  name: string;
  scientificName: string | null;
  category: string;
  season: string;
  optimalTempMin: number | null;
  optimalTempMax: number | null;
  soilType: string | null;
  waterRequirement: string | null;
  description: string | null;
}

export interface TreatmentRecord {
  id: number;
  diseaseId: number;
  treatmentType: string;
  title: string;
  instructions: string;
  irrigationAdvice: string | null;
  soilHealthTip: string | null;
  isVerifiedAgronomy: boolean;
  safetyNote: string | null;
}

export interface DiseaseRecord {
  id: number;
  cropId: number;
  cropName: string;
  cropCategory: string;
  name: string;
  scientificName: string | null;
  pathogenType: string;
  severityLevel: string;
  description: string;
  symptoms: string;
  causes: string;
  environmentalConditions: string;
  preventionMethods: string;
  treatments: TreatmentRecord[];
}

export interface UserCropRecord {
  id: number;
  userId: number;
  cropId: number;
  cropName: string;
  cropCategory: string;
  cropSeason: string;
  variety: string;
  sowingDate: string;
  fieldSizeAcres: number;
  fieldLocation: string | null;
  healthStatus: string;
  notes: string | null;
  scanCount: number;
  lastScan: DetectionRecord | null;
  createdAt: string;
}

export interface DetectionRecord {
  id: number;
  userId: number;
  userCropId: number | null;
  cropId: number | null;
  diseaseId: number | null;
  cropName: string;
  predictedDisease: string;
  isHealthy: boolean;
  confidenceScore: number;
  severity: string;
  imagePath: string;
  imageQualityNote: string | null;
  aiSummary: string;
  visibleSymptoms: string;
  recommendedTreatment: string;
  preventionMethods: string;
  advisorySource: string;
  analysisMode: string;
  createdAt: string;
  userName?: string;
  userEmail?: string;
}

export interface AnalysisResponse {
  detection: DetectionRecord;
  verifiedDisease: DiseaseRecord | null;
  verifiedProtocols: TreatmentRecord[];
  aiSupplemental: {
    advice: string;
    irrigationSuggestion: string;
    soilHealthTip: string;
    lowConfidence: boolean;
  };
}

export interface FarmerDashboardData {
  totalScans: number;
  healthyCount: number;
  diseasedCount: number;
  mostFrequentDisease: string;
  activePlots: number;
  totalAcreage: number;
  recentDetections: DetectionRecord[];
  monthlyTrend: Array<{ month: string; healthy: number; diseased: number }>;
  cropBreakdown: Array<{ cropName: string; healthy: number; diseased: number }>;
}

export interface WeatherData {
  location: string;
  temperatureC: number;
  humidityPct: number;
  rainProbabilityPct: number;
  windSpeedKmh: number;
  condition: string;
  farmingAdvisory: string;
  diseaseRiskLevel: 'Low' | 'Moderate' | 'High';
  suggestions: string[];
  dataSource: 'openweathermap_live' | 'open_meteo_live' | 'sample_demo';
  sourceLabel: string;
  observedAt: string;
}

export interface WeatherHistoryItem {
  id: number;
  location: string;
  temperatureC: number;
  humidityPct: number;
  rainProbabilityPct: number;
  windSpeedKmh: number;
  condition: string;
  dataSource: string;
  recordedAt: string;
}

export interface AdminOverviewData {
  metrics: {
    totalUsers: number;
    totalScans: number;
    healthyScans: number;
    diseasedScans: number;
    totalCrops: number;
    totalDiseases: number;
  };
  commonDiseases: Array<{ name: string; count: number }>;
  monthlyStats: Array<{ month: string; total: number; diseased: number; healthy: number }>;
  recentDetections: DetectionRecord[];
  users: Array<AppUser & { scanCount: number }>;
  activityLogs: Array<{
    id: number;
    action: string;
    entityType: string;
    entityId: number | null;
    details: string;
    adminName: string;
    createdAt: string;
  }>;
}

export type WorkspacePage =
  | 'dashboard'
  | 'detect'
  | 'history'
  | 'library'
  | 'advisory'
  | 'weather'
  | 'crops'
  | 'profile'
  | 'admin-dashboard'
  | 'admin-catalog'
  | 'admin-users';

export const APP_IMAGES = {
  heroField: '/src/assets/images/hero_krishi_field_1797140709935.jpg',
  tomatoBlight: '/src/assets/images/leaf_tomato_blight_1797140712519.jpg',
  healthyTomato: '/src/assets/images/leaf_healthy_crop_1797140710257.jpg',
  riceBlast: '/src/assets/images/leaf_rice_blast_1797140712101.jpg',
  smartAdvisory: '/src/assets/images/smart_farm_advisory_1797140709346.jpg',
} as const;
