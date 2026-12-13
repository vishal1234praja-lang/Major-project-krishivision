import { desc, eq, ilike, and, sql } from 'drizzle-orm';
import { db } from './index.ts';
import {
  adminActivityLogs,
  crops,
  detectionHistory,
  diseases,
  diseaseTreatments,
  userCrops,
  users,
  weatherRecords,
} from './schema.ts';
import { INITIAL_CROPS, INITIAL_DISEASES } from './seedData.ts';

const OWNER_ADMIN_EMAIL = 'vishal1234praja@gmail.com';

let seedPromise: Promise<void> | null = null;

function wrapDbError(context: string, error: unknown): never {
  console.error(`[DB] ${context}:`, error);
  throw new Error('A database error occurred. Please try again shortly.', {
    cause: error,
  });
}

export async function ensureSeeded(): Promise<void> {
  if (!seedPromise) {
    seedPromise = (async () => {
      try {
        const existingCrops = await db.select({ id: crops.id }).from(crops).limit(1);
        if (existingCrops.length > 0) return;

        const cropMap = new Map<string, number>();
        for (const c of INITIAL_CROPS) {
          const [inserted] = await db
            .insert(crops)
            .values(c)
            .onConflictDoNothing()
            .returning({ id: crops.id, name: crops.name });
          if (inserted) {
            cropMap.set(inserted.name, inserted.id);
          }
        }

        const allCrops = await db.select().from(crops);
        for (const c of allCrops) {
          cropMap.set(c.name, c.id);
        }

        for (const d of INITIAL_DISEASES) {
          const cropId = cropMap.get(d.cropName);
          if (!cropId) continue;

          const [insertedDisease] = await db
            .insert(diseases)
            .values({
              cropId,
              name: d.name,
              scientificName: d.scientificName,
              pathogenType: d.pathogenType,
              severityLevel: d.severityLevel,
              description: d.description,
              symptoms: d.symptoms,
              causes: d.causes,
              environmentalConditions: d.environmentalConditions,
              preventionMethods: d.preventionMethods,
            })
            .returning({ id: diseases.id });

          if (insertedDisease) {
            for (const t of d.treatments) {
              await db.insert(diseaseTreatments).values({
                diseaseId: insertedDisease.id,
                treatmentType: t.treatmentType,
                title: t.title,
                instructions: t.instructions,
                irrigationAdvice: t.irrigationAdvice,
                soilHealthTip: t.soilHealthTip,
                isVerifiedAgronomy: true,
                safetyNote: t.safetyNote,
              });
            }
          }
        }
      } catch (error) {
        seedPromise = null;
        console.error('[DB] Initial seed warning:', error);
      }
    })();
  }
  return seedPromise;
}

export async function getOrCreateUser(
  uid: string,
  email: string,
  fullName: string,
) {
  try {
    await ensureSeeded();
    const normalizedEmail = email.trim().toLowerCase();
    const isOwnerAdmin = normalizedEmail === OWNER_ADMIN_EMAIL.toLowerCase();

    const existing = await db
      .select()
      .from(users)
      .where(eq(users.uid, uid))
      .limit(1);

    if (existing.length > 0) {
      const current = existing[0];
      if (isOwnerAdmin && current.role !== 'admin') {
        const [updated] = await db
          .update(users)
          .set({ role: 'admin', updatedAt: new Date() })
          .where(eq(users.id, current.id))
          .returning();
        return updated;
      }
      return current;
    }

    const [created] = await db
      .insert(users)
      .values({
        uid,
        email: normalizedEmail,
        fullName: fullName.trim() || 'Farmer',
        role: isOwnerAdmin ? 'admin' : 'farmer',
        location: 'Nashik, Maharashtra',
        farmSizeAcres: 2.5,
        isActive: true,
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email: normalizedEmail,
          updatedAt: new Date(),
        },
      })
      .returning();

    return created;
  } catch (error) {
    wrapDbError('getOrCreateUser', error);
  }
}

export async function updateUserProfile(
  userId: number,
  data: {
    fullName?: string;
    phone?: string;
    location?: string;
    farmSizeAcres?: number;
  },
) {
  try {
    const [updated] = await db
      .update(users)
      .set({
        ...(data.fullName !== undefined ? { fullName: data.fullName } : {}),
        ...(data.phone !== undefined ? { phone: data.phone } : {}),
        ...(data.location !== undefined ? { location: data.location } : {}),
        ...(data.farmSizeAcres !== undefined
          ? { farmSizeAcres: data.farmSizeAcres }
          : {}),
        updatedAt: new Date(),
      })
      .where(eq(users.id, userId))
      .returning();
    return updated;
  } catch (error) {
    wrapDbError('updateUserProfile', error);
  }
}

export async function listCrops() {
  try {
    await ensureSeeded();
    return await db.select().from(crops).orderBy(crops.name);
  } catch (error) {
    wrapDbError('listCrops', error);
  }
}

export async function createCrop(
  adminUserId: number,
  input: {
    name: string;
    scientificName?: string;
    category: string;
    season: string;
    optimalTempMin?: number;
    optimalTempMax?: number;
    soilType?: string;
    waterRequirement?: string;
    description?: string;
  },
) {
  try {
    const [created] = await db
      .insert(crops)
      .values({
        name: input.name.trim(),
        scientificName: input.scientificName?.trim() ?? '',
        category: input.category.trim(),
        season: input.season.trim(),
        optimalTempMin: input.optimalTempMin ?? 18,
        optimalTempMax: input.optimalTempMax ?? 30,
        soilType: input.soilType?.trim() ?? 'Well-drained loamy soil',
        waterRequirement: input.waterRequirement?.trim() ?? 'Moderate',
        description: input.description?.trim() ?? '',
      })
      .returning();

    await logAdminActivity(
      adminUserId,
      'Created Crop',
      'crop',
      created.id,
      `Added crop "${created.name}" (${created.category})`,
    );
    return created;
  } catch (error) {
    wrapDbError('createCrop', error);
  }
}

export async function deleteCrop(adminUserId: number, cropId: number) {
  try {
    const [deleted] = await db
      .delete(crops)
      .where(eq(crops.id, cropId))
      .returning();
    if (deleted) {
      await logAdminActivity(
        adminUserId,
        'Deleted Crop',
        'crop',
        cropId,
        `Removed crop "${deleted.name}"`,
      );
    }
    return deleted;
  } catch (error) {
    wrapDbError('deleteCrop', error);
  }
}

export async function listDiseasesWithDetails(filters?: {
  search?: string;
  cropId?: number;
  pathogenType?: string;
}) {
  try {
    await ensureSeeded();
    const conditions = [];
    if (filters?.cropId) {
      conditions.push(eq(diseases.cropId, filters.cropId));
    }
    if (filters?.pathogenType && filters.pathogenType !== 'All') {
      conditions.push(eq(diseases.pathogenType, filters.pathogenType));
    }
    if (filters?.search && filters.search.trim()) {
      const q = `%${filters.search.trim()}%`;
      conditions.push(ilike(diseases.name, q));
    }

    const rows = await db
      .select({
        disease: diseases,
        cropName: crops.name,
        cropCategory: crops.category,
      })
      .from(diseases)
      .innerJoin(crops, eq(diseases.cropId, crops.id))
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(crops.name, diseases.name);

    const allTreatments = await db.select().from(diseaseTreatments);
    const treatmentByDisease = new Map<number, typeof allTreatments>();
    for (const t of allTreatments) {
      const list = treatmentByDisease.get(t.diseaseId) ?? [];
      list.push(t);
      treatmentByDisease.set(t.diseaseId, list);
    }

    const searchLower = filters?.search?.trim().toLowerCase();
    const enriched = rows.map((r) => ({
      ...r.disease,
      cropName: r.cropName,
      cropCategory: r.cropCategory,
      treatments: treatmentByDisease.get(r.disease.id) ?? [],
    }));

    if (searchLower && enriched.length === 0) {
      // Broaden match to crop name or symptoms if disease name alone missed
      const allRows = await db
        .select({
          disease: diseases,
          cropName: crops.name,
          cropCategory: crops.category,
        })
        .from(diseases)
        .innerJoin(crops, eq(diseases.cropId, crops.id))
        .orderBy(crops.name, diseases.name);

      return allRows
        .filter(
          (r) =>
            r.cropName.toLowerCase().includes(searchLower) ||
            r.disease.name.toLowerCase().includes(searchLower) ||
            r.disease.symptoms.toLowerCase().includes(searchLower) ||
            (r.disease.scientificName ?? '').toLowerCase().includes(searchLower),
        )
        .map((r) => ({
          ...r.disease,
          cropName: r.cropName,
          cropCategory: r.cropCategory,
          treatments: treatmentByDisease.get(r.disease.id) ?? [],
        }));
    }

    return enriched;
  } catch (error) {
    wrapDbError('listDiseasesWithDetails', error);
  }
}

export async function findMatchingDisease(
  cropName: string,
  diseaseName: string,
) {
  try {
    await ensureSeeded();
    const all = await listDiseasesWithDetails();
    const dLower = diseaseName.toLowerCase();
    const cLower = cropName.toLowerCase();

    const exact = all.find(
      (item) =>
        item.cropName.toLowerCase() === cLower &&
        (item.name.toLowerCase() === dLower ||
          dLower.includes(item.name.toLowerCase()) ||
          item.name.toLowerCase().includes(dLower)),
    );
    if (exact) return exact;

    return (
      all.find(
        (item) =>
          dLower.includes(item.name.toLowerCase()) ||
          item.name.toLowerCase().includes(dLower),
      ) ?? null
    );
  } catch (error) {
    wrapDbError('findMatchingDisease', error);
  }
}

export async function createDiseaseWithTreatment(
  adminUserId: number,
  input: {
    cropId: number;
    name: string;
    scientificName?: string;
    pathogenType: string;
    severityLevel: string;
    description: string;
    symptoms: string;
    causes: string;
    environmentalConditions: string;
    preventionMethods: string;
    treatmentTitle: string;
    treatmentType: string;
    treatmentInstructions: string;
    irrigationAdvice?: string;
    soilHealthTip?: string;
  },
) {
  try {
    const [created] = await db
      .insert(diseases)
      .values({
        cropId: input.cropId,
        name: input.name.trim(),
        scientificName: input.scientificName?.trim() ?? '',
        pathogenType: input.pathogenType.trim(),
        severityLevel: input.severityLevel.trim(),
        description: input.description.trim(),
        symptoms: input.symptoms.trim(),
        causes: input.causes.trim(),
        environmentalConditions: input.environmentalConditions.trim(),
        preventionMethods: input.preventionMethods.trim(),
      })
      .returning();

    if (input.treatmentTitle.trim() && input.treatmentInstructions.trim()) {
      await db.insert(diseaseTreatments).values({
        diseaseId: created.id,
        treatmentType: input.treatmentType.trim() || 'Cultural & IPM',
        title: input.treatmentTitle.trim(),
        instructions: input.treatmentInstructions.trim(),
        irrigationAdvice: input.irrigationAdvice?.trim() ?? '',
        soilHealthTip: input.soilHealthTip?.trim() ?? '',
        isVerifiedAgronomy: true,
      });
    }

    await logAdminActivity(
      adminUserId,
      'Created Disease',
      'disease',
      created.id,
      `Added disease "${created.name}" (${created.pathogenType})`,
    );
    return created;
  } catch (error) {
    wrapDbError('createDiseaseWithTreatment', error);
  }
}

export async function updateDiseaseRecord(
  adminUserId: number,
  diseaseId: number,
  input: {
    name?: string;
    scientificName?: string;
    pathogenType?: string;
    severityLevel?: string;
    description?: string;
    symptoms?: string;
    causes?: string;
    environmentalConditions?: string;
    preventionMethods?: string;
    treatmentTitle?: string;
    treatmentInstructions?: string;
    irrigationAdvice?: string;
    soilHealthTip?: string;
  },
) {
  try {
    const [updated] = await db
      .update(diseases)
      .set({
        ...(input.name !== undefined ? { name: input.name.trim() } : {}),
        ...(input.scientificName !== undefined
          ? { scientificName: input.scientificName.trim() }
          : {}),
        ...(input.pathogenType !== undefined
          ? { pathogenType: input.pathogenType.trim() }
          : {}),
        ...(input.severityLevel !== undefined
          ? { severityLevel: input.severityLevel.trim() }
          : {}),
        ...(input.description !== undefined
          ? { description: input.description.trim() }
          : {}),
        ...(input.symptoms !== undefined
          ? { symptoms: input.symptoms.trim() }
          : {}),
        ...(input.causes !== undefined ? { causes: input.causes.trim() } : {}),
        ...(input.environmentalConditions !== undefined
          ? { environmentalConditions: input.environmentalConditions.trim() }
          : {}),
        ...(input.preventionMethods !== undefined
          ? { preventionMethods: input.preventionMethods.trim() }
          : {}),
        updatedAt: new Date(),
      })
      .where(eq(diseases.id, diseaseId))
      .returning();

    if (updated && input.treatmentInstructions !== undefined) {
      const existingTreatments = await db
        .select()
        .from(diseaseTreatments)
        .where(eq(diseaseTreatments.diseaseId, diseaseId))
        .limit(1);

      if (existingTreatments.length > 0) {
        await db
          .update(diseaseTreatments)
          .set({
            title: input.treatmentTitle?.trim() || existingTreatments[0].title,
            instructions: input.treatmentInstructions.trim(),
            irrigationAdvice:
              input.irrigationAdvice?.trim() ??
              existingTreatments[0].irrigationAdvice,
            soilHealthTip:
              input.soilHealthTip?.trim() ??
              existingTreatments[0].soilHealthTip,
            updatedAt: new Date(),
          })
          .where(eq(diseaseTreatments.id, existingTreatments[0].id));
      } else {
        await db.insert(diseaseTreatments).values({
          diseaseId,
          treatmentType: 'Integrated Management',
          title: input.treatmentTitle?.trim() || 'Agronomic Management Plan',
          instructions: input.treatmentInstructions.trim(),
          irrigationAdvice: input.irrigationAdvice?.trim() ?? '',
          soilHealthTip: input.soilHealthTip?.trim() ?? '',
          isVerifiedAgronomy: true,
        });
      }
    }

    if (updated) {
      await logAdminActivity(
        adminUserId,
        'Updated Disease',
        'disease',
        diseaseId,
        `Updated disease "${updated.name}"`,
      );
    }
    return updated;
  } catch (error) {
    wrapDbError('updateDiseaseRecord', error);
  }
}

export async function deleteDiseaseRecord(
  adminUserId: number,
  diseaseId: number,
) {
  try {
    const [deleted] = await db
      .delete(diseases)
      .where(eq(diseases.id, diseaseId))
      .returning();
    if (deleted) {
      await logAdminActivity(
        adminUserId,
        'Deleted Disease',
        'disease',
        diseaseId,
        `Deleted disease "${deleted.name}"`,
      );
    }
    return deleted;
  } catch (error) {
    wrapDbError('deleteDiseaseRecord', error);
  }
}

// Farmer User Crops CRUD
export async function listUserCrops(userId: number) {
  try {
    const rows = await db
      .select({
        userCrop: userCrops,
        cropName: crops.name,
        cropCategory: crops.category,
        cropSeason: crops.season,
      })
      .from(userCrops)
      .innerJoin(crops, eq(userCrops.cropId, crops.id))
      .where(eq(userCrops.userId, userId))
      .orderBy(desc(userCrops.createdAt));

    const userDetections = await db
      .select()
      .from(detectionHistory)
      .where(eq(detectionHistory.userId, userId))
      .orderBy(desc(detectionHistory.createdAt));

    return rows.map((r) => {
      const plotScans = userDetections.filter(
        (d) => d.userCropId === r.userCrop.id,
      );
      return {
        ...r.userCrop,
        cropName: r.cropName,
        cropCategory: r.cropCategory,
        cropSeason: r.cropSeason,
        scanCount: plotScans.length,
        lastScan: plotScans[0] ?? null,
      };
    });
  } catch (error) {
    wrapDbError('listUserCrops', error);
  }
}

export async function createUserCrop(
  userId: number,
  input: {
    cropId: number;
    variety: string;
    sowingDate: string;
    fieldSizeAcres: number;
    fieldLocation?: string;
    healthStatus?: string;
    notes?: string;
  },
) {
  try {
    const [created] = await db
      .insert(userCrops)
      .values({
        userId,
        cropId: input.cropId,
        variety: input.variety.trim(),
        sowingDate: input.sowingDate.trim(),
        fieldSizeAcres: input.fieldSizeAcres,
        fieldLocation: input.fieldLocation?.trim() ?? '',
        healthStatus: input.healthStatus?.trim() || 'Healthy',
        notes: input.notes?.trim() ?? '',
      })
      .returning();
    return created;
  } catch (error) {
    wrapDbError('createUserCrop', error);
  }
}

export async function updateUserCrop(
  userId: number,
  id: number,
  input: {
    variety?: string;
    sowingDate?: string;
    fieldSizeAcres?: number;
    fieldLocation?: string;
    healthStatus?: string;
    notes?: string;
  },
) {
  try {
    const [updated] = await db
      .update(userCrops)
      .set({
        ...(input.variety !== undefined ? { variety: input.variety.trim() } : {}),
        ...(input.sowingDate !== undefined
          ? { sowingDate: input.sowingDate.trim() }
          : {}),
        ...(input.fieldSizeAcres !== undefined
          ? { fieldSizeAcres: input.fieldSizeAcres }
          : {}),
        ...(input.fieldLocation !== undefined
          ? { fieldLocation: input.fieldLocation.trim() }
          : {}),
        ...(input.healthStatus !== undefined
          ? { healthStatus: input.healthStatus.trim() }
          : {}),
        ...(input.notes !== undefined ? { notes: input.notes.trim() } : {}),
        updatedAt: new Date(),
      })
      .where(and(eq(userCrops.id, id), eq(userCrops.userId, userId)))
      .returning();
    return updated;
  } catch (error) {
    wrapDbError('updateUserCrop', error);
  }
}

export async function deleteUserCrop(userId: number, id: number) {
  try {
    const [deleted] = await db
      .delete(userCrops)
      .where(and(eq(userCrops.id, id), eq(userCrops.userId, userId)))
      .returning();
    return deleted;
  } catch (error) {
    wrapDbError('deleteUserCrop', error);
  }
}

// Detection History
export async function saveDetectionRecord(input: {
  userId: number;
  userCropId?: number | null;
  cropId?: number | null;
  diseaseId?: number | null;
  cropName: string;
  predictedDisease: string;
  isHealthy: boolean;
  confidenceScore: number;
  severity: string;
  imagePath: string;
  imageQualityNote?: string;
  aiSummary: string;
  visibleSymptoms: string;
  recommendedTreatment: string;
  preventionMethods: string;
  advisorySource: string;
  analysisMode: string;
}) {
  try {
    const [created] = await db
      .insert(detectionHistory)
      .values({
        userId: input.userId,
        userCropId: input.userCropId ?? null,
        cropId: input.cropId ?? null,
        diseaseId: input.diseaseId ?? null,
        cropName: input.cropName,
        predictedDisease: input.predictedDisease,
        isHealthy: input.isHealthy,
        confidenceScore: input.confidenceScore,
        severity: input.severity,
        imagePath: input.imagePath,
        imageQualityNote: input.imageQualityNote ?? '',
        aiSummary: input.aiSummary,
        visibleSymptoms: input.visibleSymptoms,
        recommendedTreatment: input.recommendedTreatment,
        preventionMethods: input.preventionMethods,
        advisorySource: input.advisorySource,
        analysisMode: input.analysisMode,
      })
      .returning();

    // Update linked user_crop healthStatus automatically
    if (input.userCropId) {
      await db
        .update(userCrops)
        .set({
          healthStatus: input.isHealthy
            ? 'Healthy'
            : input.severity === 'Mild'
              ? 'At Risk'
              : 'Diseased',
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(userCrops.id, input.userCropId),
            eq(userCrops.userId, input.userId),
          ),
        );
    }

    return created;
  } catch (error) {
    wrapDbError('saveDetectionRecord', error);
  }
}

export async function listUserDetections(userId: number) {
  try {
    return await db
      .select()
      .from(detectionHistory)
      .where(eq(detectionHistory.userId, userId))
      .orderBy(desc(detectionHistory.createdAt));
  } catch (error) {
    wrapDbError('listUserDetections', error);
  }
}

export async function getDetectionById(
  id: number,
  userId: number,
  isAdmin: boolean,
) {
  try {
    const rows = await db
      .select()
      .from(detectionHistory)
      .where(
        isAdmin
          ? eq(detectionHistory.id, id)
          : and(eq(detectionHistory.id, id), eq(detectionHistory.userId, userId)),
      )
      .limit(1);
    return rows[0] ?? null;
  } catch (error) {
    wrapDbError('getDetectionById', error);
  }
}

export async function deleteDetectionById(
  id: number,
  userId: number,
  isAdmin: boolean,
) {
  try {
    const [deleted] = await db
      .delete(detectionHistory)
      .where(
        isAdmin
          ? eq(detectionHistory.id, id)
          : and(eq(detectionHistory.id, id), eq(detectionHistory.userId, userId)),
      )
      .returning();
    return deleted ?? null;
  } catch (error) {
    wrapDbError('deleteDetectionById', error);
  }
}

export async function getFarmerDashboardStats(userId: number) {
  try {
    const detections = await listUserDetections(userId);
    const plots = await listUserCrops(userId);

    const totalScans = detections.length;
    const healthyCount = detections.filter((d) => d.isHealthy).length;
    const diseasedCount = totalScans - healthyCount;

    const diseaseFreq = new Map<string, number>();
    const cropFreq = new Map<string, { healthy: number; diseased: number }>();
    const monthlyMap = new Map<string, { healthy: number; diseased: number }>();

    for (const d of detections) {
      if (!d.isHealthy) {
        diseaseFreq.set(
          d.predictedDisease,
          (diseaseFreq.get(d.predictedDisease) ?? 0) + 1,
        );
      }
      const cropBucket = cropFreq.get(d.cropName) ?? { healthy: 0, diseased: 0 };
      if (d.isHealthy) cropBucket.healthy += 1;
      else cropBucket.diseased += 1;
      cropFreq.set(d.cropName, cropBucket);

      const dt = new Date(d.createdAt);
      const monthKey = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
      const mBucket = monthlyMap.get(monthKey) ?? { healthy: 0, diseased: 0 };
      if (d.isHealthy) mBucket.healthy += 1;
      else mBucket.diseased += 1;
      monthlyMap.set(monthKey, mBucket);
    }

    let mostFrequentDisease = 'None recorded';
    let maxFreq = 0;
    for (const [name, count] of diseaseFreq.entries()) {
      if (count > maxFreq) {
        maxFreq = count;
        mostFrequentDisease = name;
      }
    }

    const monthlyTrend = Array.from(monthlyMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-6)
      .map(([month, counts]) => ({ month, ...counts }));

    const cropBreakdown = Array.from(cropFreq.entries()).map(
      ([cropName, counts]) => ({ cropName, ...counts }),
    );

    const totalAcreage = plots.reduce((acc, p) => acc + (p.fieldSizeAcres || 0), 0);

    return {
      totalScans,
      healthyCount,
      diseasedCount,
      mostFrequentDisease,
      activePlots: plots.length,
      totalAcreage: Number(totalAcreage.toFixed(2)),
      recentDetections: detections.slice(0, 6),
      monthlyTrend,
      cropBreakdown,
    };
  } catch (error) {
    wrapDbError('getFarmerDashboardStats', error);
  }
}

// Weather Records
export async function saveWeatherRecord(input: {
  userId?: number | null;
  location: string;
  temperatureC: number;
  humidityPct: number;
  rainProbabilityPct: number;
  windSpeedKmh: number;
  condition: string;
  farmingAdvisory: string;
  dataSource: string;
}) {
  try {
    const [created] = await db
      .insert(weatherRecords)
      .values({
        userId: input.userId ?? null,
        location: input.location,
        temperatureC: input.temperatureC,
        humidityPct: input.humidityPct,
        rainProbabilityPct: input.rainProbabilityPct,
        windSpeedKmh: input.windSpeedKmh,
        condition: input.condition,
        farmingAdvisory: input.farmingAdvisory,
        dataSource: input.dataSource,
      })
      .returning();
    return created;
  } catch (error) {
    wrapDbError('saveWeatherRecord', error);
  }
}

export async function listRecentWeather(userId: number) {
  try {
    return await db
      .select()
      .from(weatherRecords)
      .where(eq(weatherRecords.userId, userId))
      .orderBy(desc(weatherRecords.recordedAt))
      .limit(6);
  } catch (error) {
    wrapDbError('listRecentWeather', error);
  }
}

// Admin Logging & Analytics
export async function logAdminActivity(
  adminUserId: number | null,
  action: string,
  entityType: string,
  entityId: number | null,
  details: string,
) {
  try {
    await db.insert(adminActivityLogs).values({
      adminUserId,
      action,
      entityType,
      entityId,
      details,
    });
  } catch (error) {
    console.error('[DB] Failed to write admin activity log:', error);
  }
}

export async function getAdminOverview() {
  try {
    await ensureSeeded();
    const allUsers = await db.select().from(users).orderBy(desc(users.createdAt));
    const allDetections = await db
      .select({
        detection: detectionHistory,
        userName: users.fullName,
        userEmail: users.email,
      })
      .from(detectionHistory)
      .innerJoin(users, eq(detectionHistory.userId, users.id))
      .orderBy(desc(detectionHistory.createdAt));

    const allCrops = await db.select().from(crops);
    const allDiseases = await db.select().from(diseases);
    const logs = await db
      .select({
        log: adminActivityLogs,
        adminName: users.fullName,
      })
      .from(adminActivityLogs)
      .leftJoin(users, eq(adminActivityLogs.adminUserId, users.id))
      .orderBy(desc(adminActivityLogs.createdAt))
      .limit(20);

    const totalUsers = allUsers.length;
    const totalScans = allDetections.length;
    const healthyScans = allDetections.filter((d) => d.detection.isHealthy).length;
    const diseasedScans = totalScans - healthyScans;

    const commonDiseaseMap = new Map<string, number>();
    const monthlyMap = new Map<string, { total: number; diseased: number; healthy: number }>();

    for (const row of allDetections) {
      const d = row.detection;
      if (!d.isHealthy) {
        commonDiseaseMap.set(
          d.predictedDisease,
          (commonDiseaseMap.get(d.predictedDisease) ?? 0) + 1,
        );
      }
      const dt = new Date(d.createdAt);
      const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
      const bucket = monthlyMap.get(key) ?? { total: 0, diseased: 0, healthy: 0 };
      bucket.total += 1;
      if (d.isHealthy) bucket.healthy += 1;
      else bucket.diseased += 1;
      monthlyMap.set(key, bucket);
    }

    const commonDiseases = Array.from(commonDiseaseMap.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);

    const monthlyStats = Array.from(monthlyMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-6)
      .map(([month, counts]) => ({ month, ...counts }));

    const scanCountsByUser = new Map<number, number>();
    for (const row of allDetections) {
      scanCountsByUser.set(
        row.detection.userId,
        (scanCountsByUser.get(row.detection.userId) ?? 0) + 1,
      );
    }

    return {
      metrics: {
        totalUsers,
        totalScans,
        healthyScans,
        diseasedScans,
        totalCrops: allCrops.length,
        totalDiseases: allDiseases.length,
      },
      commonDiseases,
      monthlyStats,
      recentDetections: allDetections.slice(0, 10).map((r) => ({
        ...r.detection,
        userName: r.userName,
        userEmail: r.userEmail,
      })),
      users: allUsers.map((u) => ({
        ...u,
        scanCount: scanCountsByUser.get(u.id) ?? 0,
      })),
      activityLogs: logs.map((l) => ({
        ...l.log,
        adminName: l.adminName ?? 'System',
      })),
    };
  } catch (error) {
    wrapDbError('getAdminOverview', error);
  }
}

export async function updateUserAdminStatus(
  adminUserId: number,
  targetUserId: number,
  updates: { role?: 'farmer' | 'admin'; isActive?: boolean },
) {
  try {
    const [updated] = await db
      .update(users)
      .set({
        ...(updates.role !== undefined ? { role: updates.role } : {}),
        ...(updates.isActive !== undefined ? { isActive: updates.isActive } : {}),
        updatedAt: new Date(),
      })
      .where(eq(users.id, targetUserId))
      .returning();

    if (updated) {
      await logAdminActivity(
        adminUserId,
        'Updated User Account',
        'user',
        targetUserId,
        `Updated ${updated.email}: role=${updated.role}, active=${updated.isActive}`,
      );
    }
    return updated;
  } catch (error) {
    wrapDbError('updateUserAdminStatus', error);
  }
}

export async function getPublicStats() {
  try {
    await ensureSeeded();
    const [cropCount] = await db.select({ count: sql<number>`count(*)::int` }).from(crops);
    const [diseaseCount] = await db.select({ count: sql<number>`count(*)::int` }).from(diseases);
    const [treatmentCount] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(diseaseTreatments);
    return {
      supportedCrops: cropCount?.count ?? 8,
      catalogedDiseases: diseaseCount?.count ?? 11,
      verifiedProtocols: treatmentCount?.count ?? 12,
    };
  } catch (error) {
    console.error('[DB] Public stats fallback:', error);
    return {
      supportedCrops: 8,
      catalogedDiseases: 11,
      verifiedProtocols: 12,
    };
  }
}
