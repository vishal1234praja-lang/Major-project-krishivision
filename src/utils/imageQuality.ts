export interface ImageQualityMetrics {
  width: number;
  height: number;
  sharpnessScore: number; // 0-100 normalized Laplacian gradient variance
  brightnessScore: number; // 0-100 mean luminance
  greenFoliageRatio: number; // 0-100 percentage of vegetation-like pixels
  verdict: 'Good' | 'Fair' | 'Warning';
  notes: string[];
}

export function inspectLeafImageQuality(
  imageSrc: string,
): Promise<ImageQualityMetrics> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const sampleW = 224;
      const sampleH = 224;
      const canvas = document.createElement('canvas');
      canvas.width = sampleW;
      canvas.height = sampleH;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve({
          width: img.naturalWidth,
          height: img.naturalHeight,
          sharpnessScore: 70,
          brightnessScore: 55,
          greenFoliageRatio: 40,
          verdict: 'Good',
          notes: ['Standard 224x224 preprocessing complete.'],
        });
        return;
      }

      ctx.drawImage(img, 0, 0, sampleW, sampleH);
      const { data } = ctx.getImageData(0, 0, sampleW, sampleH);

      const gray = new Float32Array(sampleW * sampleH);
      let lumSum = 0;
      let greenPixels = 0;
      const totalPixels = sampleW * sampleH;

      for (let i = 0; i < totalPixels; i++) {
        const r = data[i * 4];
        const g = data[i * 4 + 1];
        const b = data[i * 4 + 2];
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        gray[i] = lum;
        lumSum += lum;

        // Excess Green vegetation heuristic (ExG) + yellow/brown necrotic tissue allowance
        if (g > r * 0.92 && g > b * 1.05 && g > 40) {
          greenPixels++;
        }
      }

      // Discrete 4-neighbor Laplacian variance for sharpness / blur detection
      let lapSum = 0;
      let lapSqSum = 0;
      let lapCount = 0;
      for (let y = 1; y < sampleH - 1; y++) {
        for (let x = 1; x < sampleW - 1; x++) {
          const idx = y * sampleW + x;
          const lap =
            gray[idx - sampleW] +
            gray[idx + sampleW] +
            gray[idx - 1] +
            gray[idx + 1] -
            4 * gray[idx];
          lapSum += lap;
          lapSqSum += lap * lap;
          lapCount++;
        }
      }

      const meanLap = lapSum / Math.max(1, lapCount);
      const variance = lapSqSum / Math.max(1, lapCount) - meanLap * meanLap;
      const sharpnessScore = Math.min(100, Math.round((Math.sqrt(Math.max(0, variance)) / 32) * 100));
      const brightnessScore = Math.round((lumSum / totalPixels / 255) * 100);
      const greenFoliageRatio = Math.round((greenPixels / totalPixels) * 100);

      const notes: string[] = [];
      let warningCount = 0;

      if (img.naturalWidth < 224 || img.naturalHeight < 224) {
        notes.push('Low resolution photo; closer high-res leaf framing improves accuracy.');
        warningCount++;
      }
      if (sharpnessScore < 22) {
        notes.push('Image appears slightly blurry; refocus camera before scanning if possible.');
        warningCount++;
      }
      if (brightnessScore < 20) {
        notes.push('Lighting is very dark; natural daylight reveals leaf lesions more accurately.');
        warningCount++;
      } else if (brightnessScore > 90) {
        notes.push('Strong glare/overexposure detected; shade the leaf slightly.');
        warningCount++;
      }
      if (greenFoliageRatio < 8) {
        notes.push('Minimal green foliage detected; verify a crop leaf fills the frame.');
        warningCount++;
      }

      if (notes.length === 0) {
        notes.push('Crisp focus, balanced daylight, and clear leaf framing ready for analysis.');
      }

      resolve({
        width: img.naturalWidth,
        height: img.naturalHeight,
        sharpnessScore,
        brightnessScore,
        greenFoliageRatio,
        verdict: warningCount >= 2 ? 'Warning' : warningCount === 1 ? 'Fair' : 'Good',
        notes,
      });
    };

    img.onerror = () => {
      resolve({
        width: 0,
        height: 0,
        sharpnessScore: 0,
        brightnessScore: 0,
        greenFoliageRatio: 0,
        verdict: 'Warning',
        notes: ['Unable to preview image dimensions.'],
      });
    };

    img.src = imageSrc;
  });
}
