export interface SeedCrop {
  name: string;
  scientificName: string;
  category: string;
  season: string;
  optimalTempMin: number;
  optimalTempMax: number;
  soilType: string;
  waterRequirement: string;
  description: string;
}

export interface SeedDisease {
  cropName: string;
  name: string;
  scientificName: string;
  pathogenType: string;
  severityLevel: string;
  description: string;
  symptoms: string;
  causes: string;
  environmentalConditions: string;
  preventionMethods: string;
  treatments: Array<{
    treatmentType: string;
    title: string;
    instructions: string;
    irrigationAdvice: string;
    soilHealthTip: string;
    safetyNote: string;
  }>;
}

export const INITIAL_CROPS: SeedCrop[] = [
  {
    name: 'Tomato',
    scientificName: 'Solanum lycopersicum',
    category: 'Vegetable',
    season: 'Rabi / Year-round',
    optimalTempMin: 20,
    optimalTempMax: 28,
    soilType: 'Well-drained fertile sandy loam (pH 6.0–6.8)',
    waterRequirement: 'Moderate — regular drip irrigation preferred',
    description:
      'High-value solanaceous vegetable sensitive to foliar fungal blights during humid weather.',
  },
  {
    name: 'Potato',
    scientificName: 'Solanum tuberosum',
    category: 'Vegetable',
    season: 'Rabi',
    optimalTempMin: 15,
    optimalTempMax: 24,
    soilType: 'Loose, deep, well-aerated loamy soil (pH 5.5–6.5)',
    waterRequirement: 'Moderate to high during tuber initiation',
    description:
      'Cool-season tuber crop requiring strict canopy ventilation and blight scouting.',
  },
  {
    name: 'Rice',
    scientificName: 'Oryza sativa',
    category: 'Cereal',
    season: 'Kharif',
    optimalTempMin: 22,
    optimalTempMax: 34,
    soilType: 'Clayey loam with good water-holding capacity',
    waterRequirement: 'High — controlled shallow submergence or AWD',
    description:
      'Staple monsoon grain crop vulnerable to fungal blast and bacterial leaf blight under excess nitrogen.',
  },
  {
    name: 'Wheat',
    scientificName: 'Triticum aestivum',
    category: 'Cereal',
    season: 'Rabi',
    optimalTempMin: 12,
    optimalTempMax: 25,
    soilType: 'Well-drained clay loam to alluvial loam',
    waterRequirement: 'Moderate — critical irrigation at crown root initiation',
    description:
      'Winter cereal crop requiring rust monitoring during cool, dewy mornings.',
  },
  {
    name: 'Maize',
    scientificName: 'Zea mays',
    category: 'Cereal',
    season: 'Kharif / Rabi',
    optimalTempMin: 20,
    optimalTempMax: 32,
    soilType: 'Deep, rich, well-drained loam (pH 6.0–7.2)',
    waterRequirement: 'Moderate — sensitive to waterlogging',
    description:
      'Versatile grain and fodder crop requiring balanced potassium and drainage.',
  },
  {
    name: 'Cotton',
    scientificName: 'Gossypium hirsutum',
    category: 'Cash Crop',
    season: 'Kharif',
    optimalTempMin: 24,
    optimalTempMax: 35,
    soilType: 'Deep black cotton soil (Vertisols) or alluvial loam',
    waterRequirement: 'Moderate — avoid excess moisture at boll opening',
    description:
      'Warm-season fiber crop susceptible to leaf spots and sucking-pest-vectored viral curl.',
  },
  {
    name: 'Apple',
    scientificName: 'Malus domestica',
    category: 'Fruit',
    season: 'Temperate Perennial',
    optimalTempMin: 10,
    optimalTempMax: 24,
    soilType: 'Deep, well-drained loamy hill soil (pH 5.8–6.8)',
    waterRequirement: 'Moderate — consistent spring moisture',
    description:
      'Temperate orchard crop where spring leaf sanitation governs scab control.',
  },
  {
    name: 'Grape',
    scientificName: 'Vitis vinifera',
    category: 'Fruit',
    season: 'Perennial / Rabi Pruning',
    optimalTempMin: 18,
    optimalTempMax: 32,
    soilType: 'Well-drained sandy loam with low salinity',
    waterRequirement: 'Controlled drip irrigation with canopy pruning',
    description:
      'Perennial vine crop requiring open trellis airflow to minimize fungal rot.',
  },
];

export const INITIAL_DISEASES: SeedDisease[] = [
  {
    cropName: 'Tomato',
    name: 'Early Blight',
    scientificName: 'Alternaria solani',
    pathogenType: 'Fungal',
    severityLevel: 'Moderate',
    description:
      'A common fungal disease affecting tomato foliage, stems, and fruit, beginning on older lower leaves and advancing upward.',
    symptoms:
      'Dark brown to black circular lesions with distinct concentric rings ("target spots"), surrounded by a narrow yellow chlorotic halo.',
    causes:
      'Overwintering Alternaria solani spores in infected crop debris or soil splashed onto lower foliage by rain or overhead watering.',
    environmentalConditions:
      'Warm temperatures (24–29 °C) paired with alternating wet/dry periods, heavy dew, or humid foliage.',
    preventionMethods:
      'Practice 2–3 year rotation away from solanaceous crops, stake and prune lower leaves, mulch soil surface, and remove infected debris after harvest.',
    treatments: [
      {
        treatmentType: 'Cultural & Sanitation',
        title: 'Lower Canopy Pruning & Organic Mulching',
        instructions:
          'Promptly remove and destroy heavily spotted lower leaves using sanitized shears. Apply clean straw or dry leaf mulch around plant bases to block soil-borne spore splash.',
        irrigationAdvice:
          'Switch to morning drip or root-zone watering; avoid overhead sprinklers so foliage dries before evening.',
        soilHealthTip:
          'Maintain balanced nitrogen and potassium with well-composted organic matter to strengthen leaf cell walls.',
        safetyNote:
          'If lesion spread accelerates across >15% of canopy, consult a local Krishi Vigyan Kendra (KVK) agronomist before selecting any registered bio-fungicide or protectant.',
      },
      {
        treatmentType: 'Biological IPM',
        title: 'Beneficial Microbe Preventive Foliar Support',
        instructions:
          'Incorporate certified Trichoderma-enriched compost into root zones and discuss approved bio-protectant sprays with your local extension advisor during humid spells.',
        irrigationAdvice:
          'Irrigate at soil field capacity without standing puddles between beds.',
        soilHealthTip:
          'Test soil pH annually and keep between 6.2 and 6.8 for optimal calcium and magnesium uptake.',
        safetyNote:
          'Always follow label intervals and local agricultural department guidelines; never mix unverified chemical cocktails.',
      },
    ],
  },
  {
    cropName: 'Tomato',
    name: 'Late Blight',
    scientificName: 'Phytophthora infestans',
    pathogenType: 'Oomycete',
    severityLevel: 'Critical',
    description:
      'A rapid-spreading water-mold disease capable of defoliating tomato and potato fields within days under cool, wet weather.',
    symptoms:
      'Large, irregular, water-soaked dark green to purplish-black blotches on leaves and stems; faint white fuzzy spore growth on leaf undersides in high humidity.',
    causes:
      'Airborne sporangia carried by wind and rain from nearby infected tomato/potato plants or volunteer tubers.',
    environmentalConditions:
      'Cool nights (12–20 °C), overcast days, prolonged leaf wetness (>10 hours), and relative humidity above 85%.',
    preventionMethods:
      'Plant blight-tolerant varieties, ensure wide row spacing for wind flow, scout daily during cool monsoon spells, and eliminate volunteer potato/tomato plants.',
    treatments: [
      {
        treatmentType: 'Integrated Management',
        title: 'Immediate Isolation & Extension Escalation',
        instructions:
          'Isolate and bag severely blighted plants immediately to stop airborne spore dispersal. Do not compost infected foliage. Contact your district agronomy officer for verified region-approved oomycete management.',
        irrigationAdvice:
          'Halt overhead irrigation immediately and improve furrow drainage to reduce micro-climate humidity.',
        soilHealthTip:
          'Avoid excessive late-stage nitrogen that produces dense, slow-drying succulent foliage.',
        safetyNote:
          'Late blight spreads aggressively; always obtain verified local agricultural extension prescriptions rather than guessing chemical dosages.',
      },
    ],
  },
  {
    cropName: 'Tomato',
    name: 'Bacterial Leaf Spot',
    scientificName: 'Xanthomonas campestris pv. vesicatoria',
    pathogenType: 'Bacterial',
    severityLevel: 'Moderate',
    description:
      'Seed- and splash-borne bacterial infection causing dark greasy leaf spots, premature leaf drop, and raised scabby fruit blemishes.',
    symptoms:
      'Small, irregular dark brown to black water-soaked specks on leaves that coalesce into ragged scorched patches, often with yellow margins.',
    causes:
      'Infected seed, transplants, or bacteria persisting on plant debris spread via wind-driven rain and wet-foliage handling.',
    environmentalConditions:
      'Warm temperatures (25–30 °C), frequent rainfall, high humidity, and working in wet fields.',
    preventionMethods:
      'Use certified disease-free seed, avoid handling plants when wet, sanitize stakes and tools, and rotate out of tomato and pepper for 2+ years.',
    treatments: [
      {
        treatmentType: 'Cultural & Bio-Sanitation',
        title: 'Dry-Foliage Handling & Tool Disinfection',
        instructions:
          'Stop field pruning or harvesting while leaves are wet. Remove severely blighted leaves carefully and sanitize stakes/hands between rows.',
        irrigationAdvice:
          'Irrigate strictly at soil level early in the day.',
        soilHealthTip:
          'Add organic compost to boost beneficial rhizosphere diversity and reduce root stress.',
        safetyNote:
          'Bacterial diseases do not respond to standard fungicides; verify approved copper-free or biological options with your local agronomist.',
      },
    ],
  },
  {
    cropName: 'Potato',
    name: 'Potato Late Blight',
    scientificName: 'Phytophthora infestans',
    pathogenType: 'Oomycete',
    severityLevel: 'Critical',
    description:
      'Devastating foliar and tuber blight of potato caused by the oomycete Phytophthora infestans.',
    symptoms:
      'Dark brown-black water-soaked lesions starting at leaf tips or margins with pale green borders; whitish mildew ring underneath in morning dew.',
    causes:
      'Infected seed tubers, cull piles, and wind-blown sporangia from neighboring fields.',
    environmentalConditions:
      'Cool moist weather (13–21 °C), foggy mornings, and >85% relative humidity.',
    preventionMethods:
      'Plant certified disease-free seed tubers, hill soil well over developing tubers to shield them from washed spores, and destroy cull piles.',
    treatments: [
      {
        treatmentType: 'Cultural & IPM',
        title: 'Protective Hilling & Canopy Monitoring',
        instructions:
          'Maintain firm soil ridges over tubers, remove early hot-spot plants in sealed bags, and consult regional blight forecast advisories before harvesting.',
        irrigationAdvice:
          'Avoid evening irrigation and prevent standing water in furrows.',
        soilHealthTip:
          'Ensure potassium sufficiency and loose soil structure to prevent tuber rot.',
        safetyNote:
          'Seek certified local extension approval for any blight protectant program.',
      },
    ],
  },
  {
    cropName: 'Rice',
    name: 'Rice Blast',
    scientificName: 'Magnaporthe oryzae',
    pathogenType: 'Fungal',
    severityLevel: 'High',
    description:
      'Major fungal disease of rice affecting leaves, collars, nodes, and panicle necks, capable of causing severe yield losses.',
    symptoms:
      'Distinctive spindle- or diamond-shaped lesions with grayish-white centers and reddish-brown margins on leaf blades.',
    causes:
      'Airborne fungal conidia germinating during prolonged leaf wetness, aggravated by excessive nitrogen fertilization.',
    environmentalConditions:
      'Cool night temperatures (20–24 °C), prolonged dew (>12 hours), cloudy days, and high relative humidity (>90%).',
    preventionMethods:
      'Grow blast-resistant local rice varieties, split nitrogen applications instead of heavy single doses, maintain proper water levels, and clear weed hosts on bunds.',
    treatments: [
      {
        treatmentType: 'Cultural & Nutrient Management',
        title: 'Split Nitrogen Calibration & Water Management',
        instructions:
          'Pause excess urea top-dressing immediately. Keep shallow, uniform field water levels (avoid moisture stress in upland rice) and remove grassy weeds along bunds.',
        irrigationAdvice:
          'Avoid alternate drying stress during active leaf blast outbreaks; keep consistent shallow water depth.',
        soilHealthTip:
          'Incorporate silicon-rich rice husk ash or balanced potassium to physically harden leaf epidermis against spore penetration.',
        safetyNote:
          'If neck blast risk appears near panicle emergence, consult a state agriculture officer for approved management.',
      },
    ],
  },
  {
    cropName: 'Rice',
    name: 'Brown Spot',
    scientificName: 'Bipolaris oryzae',
    pathogenType: 'Fungal',
    severityLevel: 'Moderate',
    description:
      'Fungal leaf spot frequently linked to nutrient-deficient or drought-stressed rice soils.',
    symptoms:
      'Oval to circular sesame-seed-like dark brown spots distributed evenly across leaves, sometimes with a faint yellow halo.',
    causes:
      'Seed-borne or debris-borne fungus thriving when plants suffer potassium, nitrogen, or silicon deficiency.',
    environmentalConditions:
      'High humidity (86–100%), temperatures around 25–30 °C, and poorly nourished or intermittently dry soils.',
    preventionMethods:
      'Use healthy tested seed, correct soil nutrient deficiencies via soil testing, and incorporate organic manure.',
    treatments: [
      {
        treatmentType: 'Soil & Nutrient Remediation',
        title: 'Balanced Potassium & Organic Matter Correction',
        instructions:
          'Conduct a rapid soil nutrient review and supply recommended potash and composted manure to restore plant vigor. Remove heavily infected straw after harvest.',
        irrigationAdvice:
          'Maintain steady soil moisture without severe dry-down periods.',
        soilHealthTip:
          'Apply zinc and potassium per local soil health card recommendations.',
        safetyNote:
          'Treat seed cleanly for next season under extension specialist guidance.',
      },
    ],
  },
  {
    cropName: 'Wheat',
    name: 'Yellow Stripe Rust',
    scientificName: 'Puccinia striiformis',
    pathogenType: 'Fungal',
    severityLevel: 'High',
    description:
      'Cool-weather rust disease producing bright yellow-orange spore pustules arranged in linear stripes along wheat leaves.',
    symptoms:
      'Powdery yellow-orange urediniospore pustules aligned in narrow parallel stripes between leaf veins; yellow powder rubs off on fingers.',
    causes:
      'Wind-dispersed rust spores arriving from cooler foothill or neighboring wheat zones.',
    environmentalConditions:
      'Cool temperatures (10–18 °C), morning dew, and mild winter breeze.',
    preventionMethods:
      'Sow rust-resistant wheat cultivars recommended for your agro-climatic zone, avoid overly early sowing, and eliminate volunteer wheat plants.',
    treatments: [
      {
        treatmentType: 'Integrated Management',
        title: 'Early Hot-Spot Scouting & Regional Advisory Action',
        instructions:
          'Inspect field borders weekly from tillering to flag-leaf stage. Report yellow rust foci immediately to your local agricultural department for verified intervention timing.',
        irrigationAdvice:
          'Avoid unnecessary excess irrigation during cool foggy spells.',
        soilHealthTip:
          'Balanced phosphorus and potassium support grain filling and stress tolerance.',
        safetyNote:
          'Follow official ICAR / state university rust advisories for approved interventions.',
      },
    ],
  },
  {
    cropName: 'Maize',
    name: 'Northern Corn Leaf Blight',
    scientificName: 'Exserohilum turcicum',
    pathogenType: 'Fungal',
    severityLevel: 'Moderate',
    description:
      'Foliar fungal blight reducing photosynthetic leaf area during maize silking and grain fill.',
    symptoms:
      'Long, elliptical, cigar-shaped grayish-green to tan lesions (2.5–15 cm long) running parallel to leaf edges.',
    causes:
      'Fungal spores surviving on surface maize residue dispersed by rain splash and wind.',
    environmentalConditions:
      'Moderate temperatures (18–27 °C), frequent heavy dew, and prolonged overcast humidity.',
    preventionMethods:
      'Select resistant maize hybrids, rotate crops with legumes, and plow or compost old corn stover thoroughly.',
    treatments: [
      {
        treatmentType: 'Cultural & Residue Management',
        title: 'Post-Harvest Residue Decomposition & Rotation',
        instructions:
          'Prioritize resistant hybrids in the upcoming cycle and rotate fields with non-host legume crops (soybean, green gram) to break residue carryover.',
        irrigationAdvice:
          'Irrigate at base furrows early in the morning to shorten leaf wetness duration.',
        soilHealthTip:
          'Legume rotation improves soil nitrogen and reduces foliar pathogen inoculum.',
        safetyNote:
          'Consult local agronomy services if upper ear leaves show >5% lesion coverage before tasseling.',
      },
    ],
  },
  {
    cropName: 'Cotton',
    name: 'Alternaria Leaf Spot',
    scientificName: 'Alternaria macrospora',
    pathogenType: 'Fungal',
    severityLevel: 'Moderate',
    description:
      'Foliar leaf blight affecting cotton during humid late-season stages, leading to premature defoliation if unmanaged.',
    symptoms:
      'Small circular brown spots with purple margins and papery gray centers that may crack or drop out creating a shot-hole effect.',
    causes:
      'Fungal inoculum surviving on crop debris and spreading during humid spells, especially in potassium-deficient plants.',
    environmentalConditions:
      'Warm humid weather (25–30 °C) with frequent showers or heavy dew.',
    preventionMethods:
      'Destroy previous season stalks cleanly, maintain optimal plant spacing, and ensure adequate potassium nutrition.',
    treatments: [
      {
        treatmentType: 'Cultural & Canopy Care',
        title: 'Field Hygiene & Potassium Sufficiency',
        instructions:
          'Remove fallen infected leaves where practical, avoid over-dense canopies, and verify soil potassium status via your Soil Health Card.',
        irrigationAdvice:
          'Use alternate-furrow or drip irrigation to avoid prolonged canopy humidity.',
        soilHealthTip:
          'Adequate potassium dramatically increases cotton leaf resistance to Alternaria.',
        safetyNote:
          'Consult a certified cotton extension specialist before any foliar spray.',
      },
    ],
  },
  {
    cropName: 'Apple',
    name: 'Apple Scab',
    scientificName: 'Venturia inaequalis',
    pathogenType: 'Fungal',
    severityLevel: 'Moderate',
    description:
      'Widespread orchard fungal disease causing olive-green velvety spots on apple leaves and corky lesions on fruit.',
    symptoms:
      'Olive-green to dark velvety circular spots on upper and lower leaf surfaces, later turning dark brown and causing curled leaf drop.',
    causes:
      'Ascospores discharged from fallen overwintered apple leaves during spring rains.',
    environmentalConditions:
      'Cool spring weather (13–23 °C) with frequent rain events keeping leaves wet for 9+ hours.',
    preventionMethods:
      'Rake and shred or compost fallen autumn leaves thoroughly, prune tree crowns for open air circulation, and plant scab-resistant cultivars.',
    treatments: [
      {
        treatmentType: 'Orchard Sanitation',
        title: 'Canopy Pruning & Autumn Leaf Floor Sanitation',
        instructions:
          'Prune overcrowded inner branches during dormancy to speed leaf drying after rain. Clear and accelerate decomposition of fallen orchard leaves after harvest.',
        irrigationAdvice:
          'Use under-canopy micro-sprinklers or drip lines rather than overhead watering.',
        soilHealthTip:
          'Maintain balanced orchard floor mulch away from the trunk collar.',
        safetyNote:
          'Coordinate spring preventive schedules with your regional horticulture department.',
      },
    ],
  },
  {
    cropName: 'Grape',
    name: 'Black Rot',
    scientificName: 'Guignardia bidwellii',
    pathogenType: 'Fungal',
    severityLevel: 'High',
    description:
      'Fungal disease of grapevines producing reddish-brown leaf lesions with tiny black fruiting dots and shriveled mummified berries.',
    symptoms:
      'Tan to reddish-brown circular leaf spots bordered by a narrow dark margin, dotted inside with tiny black pinhead-sized pycnidia.',
    causes:
      'Spores released from overwintered mummified berries and infected tendrils during warm spring rain.',
    environmentalConditions:
      'Warm temperatures (21–30 °C) combined with extended rain-induced leaf wetness.',
    preventionMethods:
      'Remove all mummified berries and infected canes during winter pruning, open the vine trellis for sun and airflow, and weed beneath rows.',
    treatments: [
      {
        treatmentType: 'Vineyard Sanitation',
        title: 'Mummy Removal & Open Trellis Canopy Training',
        instructions:
          'Strip and destroy shriveled berry mummies from vines and soil floor. Train shoots cleanly to maximize sunlight penetration and airflow.',
        irrigationAdvice:
          'Use subsurface or basal drip irrigation exclusively.',
        soilHealthTip:
          'Maintain well-drained root zones and avoid excessive nitrogen shoot vigor.',
        safetyNote:
          'Work with a viticulture specialist for pre-bloom preventive guidance.',
      },
    ],
  },
];
