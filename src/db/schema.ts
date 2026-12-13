import { relations } from 'drizzle-orm';
import {
  boolean,
  index,
  integer,
  pgTable,
  real,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

// 1. users
export const users = pgTable(
  'users',
  {
    id: serial('id').primaryKey(),
    uid: text('uid').notNull().unique(),
    email: text('email').notNull().unique(),
    fullName: text('full_name').notNull(),
    role: text('role').notNull().default('farmer'), // 'farmer' | 'admin'
    phone: text('phone').default(''),
    location: text('location').default('Nashik, Maharashtra'),
    farmSizeAcres: real('farm_size_acres').default(0),
    isActive: boolean('is_active').notNull().default(true),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [index('users_role_idx').on(table.role)],
);

// 2. crops
export const crops = pgTable(
  'crops',
  {
    id: serial('id').primaryKey(),
    name: text('name').notNull().unique(),
    scientificName: text('scientific_name').default(''),
    category: text('category').notNull(), // Vegetable, Cereal, Fruit, Cash Crop
    season: text('season').notNull(), // Kharif, Rabi, Zaid, Year-round
    optimalTempMin: real('optimal_temp_min').default(18),
    optimalTempMax: real('optimal_temp_max').default(30),
    soilType: text('soil_type').default('Well-drained loamy soil'),
    waterRequirement: text('water_requirement').default('Moderate'),
    description: text('description').default(''),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [index('crops_category_idx').on(table.category)],
);

// 3. user_crops
export const userCrops = pgTable(
  'user_crops',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    cropId: integer('crop_id')
      .references(() => crops.id, { onDelete: 'restrict' })
      .notNull(),
    variety: text('variety').notNull(),
    sowingDate: text('sowing_date').notNull(), // YYYY-MM-DD
    fieldSizeAcres: real('field_size_acres').notNull(),
    fieldLocation: text('field_location').default(''),
    healthStatus: text('health_status').notNull().default('Healthy'), // Healthy | At Risk | Diseased | Harvested
    notes: text('notes').default(''),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    index('user_crops_user_idx').on(table.userId),
    index('user_crops_crop_idx').on(table.cropId),
  ],
);

// 4. diseases
export const diseases = pgTable(
  'diseases',
  {
    id: serial('id').primaryKey(),
    cropId: integer('crop_id')
      .references(() => crops.id, { onDelete: 'cascade' })
      .notNull(),
    name: text('name').notNull(),
    scientificName: text('scientific_name').default(''),
    pathogenType: text('pathogen_type').notNull(), // Fungal, Bacterial, Viral, Oomycete, Healthy
    severityLevel: text('severity_level').notNull().default('Moderate'), // None, Low, Moderate, High, Critical
    description: text('description').notNull(),
    symptoms: text('symptoms').notNull(),
    causes: text('causes').notNull(),
    environmentalConditions: text('environmental_conditions').notNull(),
    preventionMethods: text('prevention_methods').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    index('diseases_crop_idx').on(table.cropId),
    index('diseases_name_idx').on(table.name),
  ],
);

// 5. disease_treatments
export const diseaseTreatments = pgTable(
  'disease_treatments',
  {
    id: serial('id').primaryKey(),
    diseaseId: integer('disease_id')
      .references(() => diseases.id, { onDelete: 'cascade' })
      .notNull(),
    treatmentType: text('treatment_type').notNull(), // Cultural, Biological, Integrated Management
    title: text('title').notNull(),
    instructions: text('instructions').notNull(),
    irrigationAdvice: text('irrigation_advice').default(''),
    soilHealthTip: text('soil_health_tip').default(''),
    isVerifiedAgronomy: boolean('is_verified_agronomy').notNull().default(true),
    safetyNote: text('safety_note').default(
      'Consult a certified local agricultural extension officer before applying any commercial fungicide or bactericide.',
    ),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [index('disease_treatments_disease_idx').on(table.diseaseId)],
);

// 6. detection_history
export const detectionHistory = pgTable(
  'detection_history',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    userCropId: integer('user_crop_id').references(() => userCrops.id, {
      onDelete: 'set null',
    }),
    cropId: integer('crop_id').references(() => crops.id, {
      onDelete: 'set null',
    }),
    diseaseId: integer('disease_id').references(() => diseases.id, {
      onDelete: 'set null',
    }),
    cropName: text('crop_name').notNull(),
    predictedDisease: text('predicted_disease').notNull(),
    isHealthy: boolean('is_healthy').notNull().default(false),
    confidenceScore: real('confidence_score').notNull(),
    severity: text('severity').notNull().default('Moderate'),
    imagePath: text('image_path').notNull(),
    imageQualityNote: text('image_quality_note').default(''),
    aiSummary: text('ai_summary').notNull(),
    visibleSymptoms: text('visible_symptoms').notNull(),
    recommendedTreatment: text('recommended_treatment').notNull(),
    preventionMethods: text('prevention_methods').notNull(),
    advisorySource: text('advisory_source')
      .notNull()
      .default('Verified Agronomy Database + AI Vision'),
    analysisMode: text('analysis_mode').notNull().default('gemini_vision'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    index('detection_history_user_idx').on(table.userId),
    index('detection_history_created_idx').on(table.createdAt),
  ],
);

// 7. weather_records
export const weatherRecords = pgTable(
  'weather_records',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id').references(() => users.id, {
      onDelete: 'set null',
    }),
    location: text('location').notNull(),
    temperatureC: real('temperature_c').notNull(),
    humidityPct: real('humidity_pct').notNull(),
    rainProbabilityPct: real('rain_probability_pct').notNull(),
    windSpeedKmh: real('wind_speed_kmh').notNull(),
    condition: text('condition').notNull(),
    farmingAdvisory: text('farming_advisory').notNull(),
    dataSource: text('data_source').notNull().default('open_meteo_live'),
    recordedAt: timestamp('recorded_at').defaultNow().notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [index('weather_records_location_idx').on(table.location)],
);

// 8. admin_activity_logs
export const adminActivityLogs = pgTable(
  'admin_activity_logs',
  {
    id: serial('id').primaryKey(),
    adminUserId: integer('admin_user_id').references(() => users.id, {
      onDelete: 'set null',
    }),
    action: text('action').notNull(),
    entityType: text('entity_type').notNull(),
    entityId: integer('entity_id'),
    details: text('details').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [index('admin_activity_created_idx').on(table.createdAt)],
);

// Drizzle Relations
export const usersRelations = relations(users, ({ many }) => ({
  userCrops: many(userCrops),
  detections: many(detectionHistory),
  weatherRecords: many(weatherRecords),
  adminLogs: many(adminActivityLogs),
}));

export const cropsRelations = relations(crops, ({ many }) => ({
  diseases: many(diseases),
  userCrops: many(userCrops),
  detections: many(detectionHistory),
}));

export const userCropsRelations = relations(userCrops, ({ one, many }) => ({
  user: one(users, { fields: [userCrops.userId], references: [users.id] }),
  crop: one(crops, { fields: [userCrops.cropId], references: [crops.id] }),
  detections: many(detectionHistory),
}));

export const diseasesRelations = relations(diseases, ({ one, many }) => ({
  crop: one(crops, { fields: [diseases.cropId], references: [crops.id] }),
  treatments: many(diseaseTreatments),
  detections: many(detectionHistory),
}));

export const diseaseTreatmentsRelations = relations(
  diseaseTreatments,
  ({ one }) => ({
    disease: one(diseases, {
      fields: [diseaseTreatments.diseaseId],
      references: [diseases.id],
    }),
  }),
);

export const detectionHistoryRelations = relations(
  detectionHistory,
  ({ one }) => ({
    user: one(users, {
      fields: [detectionHistory.userId],
      references: [users.id],
    }),
    userCrop: one(userCrops, {
      fields: [detectionHistory.userCropId],
      references: [userCrops.id],
    }),
    crop: one(crops, {
      fields: [detectionHistory.cropId],
      references: [crops.id],
    }),
    disease: one(diseases, {
      fields: [detectionHistory.diseaseId],
      references: [diseases.id],
    }),
  }),
);
