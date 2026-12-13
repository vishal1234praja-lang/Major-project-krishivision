import { GoogleGenAI, Type } from '@google/genai';

function getAiClient(): GoogleGenAI {
  const apiKey = process.env['GEMINI_API_KEY'];
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error(
      'AI analysis service is not configured. Please ensure GEMINI_API_KEY is set.',
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export interface VisionDiagnosisResult {
  isValidLeafImage: boolean;
  imageQualityIssue: string;
  detectedCrop: string;
  predictedDisease: string;
  isHealthy: boolean;
  confidenceScore: number;
  severity: 'None' | 'Mild' | 'Moderate' | 'Severe';
  shortDescription: string;
  visibleSymptoms: string;
  aiSupplementalAdvice: string;
  preventionMethods: string;
  irrigationSuggestion: string;
  soilHealthTip: string;
}

export async function analyzeCropLeafImage(params: {
  imageBase64: string;
  mimeType: string;
  selectedCropHint?: string;
}): Promise<VisionDiagnosisResult> {
  const ai = getAiClient();

  const cropHintText = params.selectedCropHint
    ? `The farmer indicated this leaf is from: ${params.selectedCropHint}. Verify visually and correct if clearly another crop.`
    : 'No crop type was pre-selected; identify the crop species from leaf morphology.';

  const systemInstruction = `You are KrishiVision's plant pathology vision model trained to assist agriculturalists with leaf disease screening.
Rules:
1. First inspect whether the image clearly shows a plant leaf or crop foliage. If it shows a non-plant object, a person, a blank screen, or is too blurry/dark to diagnose reliably, set isValidLeafImage to false, explain the exact issue in imageQualityIssue, and set confidenceScore below 35.
2. When valid, identify the crop (prefer standard names such as Tomato, Potato, Rice, Wheat, Maize, Cotton, Apple, Grape when matching) and classify whether the leaf is Healthy or exhibits a specific plant disease (e.g., Early Blight, Late Blight, Bacterial Leaf Spot, Rice Blast, Brown Spot, Yellow Stripe Rust, Northern Corn Leaf Blight, Alternaria Leaf Spot, Apple Scab, Black Rot, Powdery Mildew, etc.).
3. Provide calibrated confidenceScore between 0 and 100 reflecting visual certainty. If symptoms are ambiguous or image quality is poor, report a lower honest score (< 65).
4. SAFETY RULE: Never prescribe unsafe chemical pesticide dosages, concentrations, or unverified chemical mixes. Provide safe Integrated Pest Management (IPM), cultural sanitation, irrigation, and soil health guidance, and advise confirming commercial treatments with a local agricultural extension officer.
5. Keep all fields concise, factual, and free of markdown formatting.`;

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: {
      parts: [
        {
          inlineData: {
            mimeType: params.mimeType,
            data: params.imageBase64,
          },
        },
        {
          text: `Inspect this uploaded crop image carefully for plant disease symptoms. ${cropHintText} Return structured JSON following the schema.`,
        },
      ],
    },
    config: {
      systemInstruction,
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          isValidLeafImage: {
            type: Type.BOOLEAN,
            description: 'True if the image clearly depicts a crop leaf suitable for screening.',
          },
          imageQualityIssue: {
            type: Type.STRING,
            description: 'Empty string if clear; otherwise describe blur, poor lighting, or non-leaf content.',
          },
          detectedCrop: {
            type: Type.STRING,
            description: 'Identified crop name, e.g. Tomato, Rice, Potato, Wheat, Maize, Cotton, Apple, Grape.',
          },
          predictedDisease: {
            type: Type.STRING,
            description: 'Predicted disease name or "Healthy" if no disease symptoms are present.',
          },
          isHealthy: {
            type: Type.BOOLEAN,
            description: 'True if the leaf appears healthy without disease lesions.',
          },
          confidenceScore: {
            type: Type.NUMBER,
            description: 'Calibrated confidence percentage from 0 to 100.',
          },
          severity: {
            type: Type.STRING,
            description: 'One of: None, Mild, Moderate, Severe.',
          },
          shortDescription: {
            type: Type.STRING,
            description: '2-3 sentence summary of the visual findings and disease biology.',
          },
          visibleSymptoms: {
            type: Type.STRING,
            description: 'Concrete symptoms observed in this specific leaf image.',
          },
          aiSupplementalAdvice: {
            type: Type.STRING,
            description: 'Safe cultural and IPM care recommendations without chemical dosage prescriptions.',
          },
          preventionMethods: {
            type: Type.STRING,
            description: 'Preventive agronomic practices to reduce recurrence.',
          },
          irrigationSuggestion: {
            type: Type.STRING,
            description: 'Watering guidance tailored to this condition.',
          },
          soilHealthTip: {
            type: Type.STRING,
            description: 'Soil nutrition and drainage advice.',
          },
        },
        required: [
          'isValidLeafImage',
          'imageQualityIssue',
          'detectedCrop',
          'predictedDisease',
          'isHealthy',
          'confidenceScore',
          'severity',
          'shortDescription',
          'visibleSymptoms',
          'aiSupplementalAdvice',
          'preventionMethods',
          'irrigationSuggestion',
          'soilHealthTip',
        ],
      },
    },
  });

  const rawText = (response.text ?? '').trim();
  if (!rawText) {
    throw new Error('AI vision model returned an empty diagnosis response.');
  }

  const parsed = JSON.parse(rawText) as VisionDiagnosisResult;
  const normalizedSeverity = (['None', 'Mild', 'Moderate', 'Severe'].includes(
    parsed.severity,
  )
    ? parsed.severity
    : parsed.isHealthy
      ? 'None'
      : 'Moderate') as 'None' | 'Mild' | 'Moderate' | 'Severe';

  return {
    ...parsed,
    confidenceScore: Math.max(
      0,
      Math.min(100, Math.round(Number(parsed.confidenceScore) * 10) / 10),
    ),
    severity: normalizedSeverity,
  };
}

export interface SeasonalAdvisoryResult {
  seasonalFocus: string;
  irrigationPlan: string;
  soilCare: string;
  preventiveScouting: string;
  disclaimer: string;
}

export async function generateSeasonalFarmingAdvisory(params: {
  cropName: string;
  season: string;
  location: string;
  diseaseContext?: string;
}): Promise<SeasonalAdvisoryResult> {
  const ai = getAiClient();

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `Provide concise, practical, safe agronomic care guidance for ${params.cropName} during ${params.season} season in ${params.location}.${
      params.diseaseContext
        ? ` The farmer recently observed: ${params.diseaseContext}.`
        : ''
    } Never include chemical pesticide dosages. Focus on safe IPM, irrigation timing, soil health, and scouting.`,
    config: {
      systemInstruction:
        'You are an agricultural extension assistant. Provide safe, concise, plain-text recommendations without markdown symbols or chemical dosage instructions.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          seasonalFocus: { type: Type.STRING },
          irrigationPlan: { type: Type.STRING },
          soilCare: { type: Type.STRING },
          preventiveScouting: { type: Type.STRING },
          disclaimer: { type: Type.STRING },
        },
        required: [
          'seasonalFocus',
          'irrigationPlan',
          'soilCare',
          'preventiveScouting',
          'disclaimer',
        ],
      },
    },
  });

  const text = (response.text ?? '').trim();
  if (!text) {
    throw new Error('Could not generate seasonal advisory.');
  }
  return JSON.parse(text) as SeasonalAdvisoryResult;
}
