export interface WeatherPayload {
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

function buildAgronomicWeatherAdvice(
  tempC: number,
  humidity: number,
  rainProb: number,
  windKmh: number,
): {
  diseaseRiskLevel: 'Low' | 'Moderate' | 'High';
  farmingAdvisory: string;
  suggestions: string[];
} {
  const suggestions: string[] = [];
  let riskScore = 0;

  if (humidity >= 80 && tempC >= 16 && tempC <= 29) {
    riskScore += 2;
    suggestions.push(
      'High foliar fungal risk (blight, blast, rust): avoid overhead watering and scout lower canopies early tomorrow.',
    );
  } else if (humidity >= 68) {
    riskScore += 1;
    suggestions.push(
      'Moderate humidity detected: schedule irrigation in early morning hours so leaf surfaces dry quickly.',
    );
  } else {
    suggestions.push(
      'Lower ambient humidity reduces foliar spore germination; monitor soil moisture around shallow-rooted crops.',
    );
  }

  if (rainProb >= 60) {
    riskScore += 1;
    suggestions.push(
      'Elevated rain probability: defer scheduled irrigation and clear field drainage furrows before showers arrive.',
    );
  } else if (rainProb <= 20 && tempC >= 32) {
    suggestions.push(
      'Warm, dry conditions ahead: apply organic mulch around root zones and prioritize drip irrigation at dawn or dusk.',
    );
  }

  if (windKmh >= 15) {
    suggestions.push(
      'Brisk wind (>15 km/h): postpone foliar bio-protectant or nutrient sprays to prevent drift and uneven coverage.',
    );
  } else {
    suggestions.push(
      'Calm wind conditions are favorable for field scouting, staking, and precision care operations.',
    );
  }

  const diseaseRiskLevel: 'Low' | 'Moderate' | 'High' =
    riskScore >= 2 ? 'High' : riskScore === 1 ? 'Moderate' : 'Low';

  const farmingAdvisory =
    diseaseRiskLevel === 'High'
      ? 'Elevated moisture and favorable pathogen temperatures detected. Prioritize canopy ventilation, morning-only root irrigation, and active leaf scouting.'
      : diseaseRiskLevel === 'Moderate'
        ? 'Watch for morning dew accumulation on dense canopies. Keep soil evenly moist without leaf wetting.'
        : 'Stable field weather with low immediate foliar disease pressure. Good window for routine weeding and nutrient checks.';

  return { diseaseRiskLevel, farmingAdvisory, suggestions };
}

function decodeWmoWeatherCode(code: number): string {
  if (code === 0) return 'Clear Sky';
  if (code <= 3) return 'Partly Cloudy';
  if (code === 45 || code === 48) return 'Morning Fog & Mist';
  if (code >= 51 && code <= 57) return 'Light Drizzle';
  if (code >= 61 && code <= 67) return 'Rain Showers';
  if (code >= 80 && code <= 82) return 'Passing Rain Showers';
  if (code >= 95) return 'Thunderstorm Activity';
  return 'Mild Partly Cloudy';
}

const SAMPLE_PROFILES: Record<
  string,
  { temp: number; humidity: number; rain: number; wind: number; condition: string }
> = {
  nashik: {
    temp: 26.4,
    humidity: 72,
    rain: 35,
    wind: 11.2,
    condition: 'Partly Cloudy',
  },
  pune: {
    temp: 27.8,
    humidity: 68,
    rain: 28,
    wind: 12.6,
    condition: 'Light Breeze',
  },
  ludhiana: {
    temp: 22.5,
    humidity: 79,
    rain: 18,
    wind: 8.4,
    condition: 'Morning Mist & Sun',
  },
  bengaluru: {
    temp: 24.6,
    humidity: 81,
    rain: 58,
    wind: 13.5,
    condition: 'Cloudy with Passing Showers',
  },
  indore: {
    temp: 29.1,
    humidity: 56,
    rain: 15,
    wind: 14.1,
    condition: 'Mostly Sunny',
  },
};

export async function fetchFarmingWeather(rawLocation: string): Promise<WeatherPayload> {
  const location = rawLocation.trim().slice(0, 80) || 'Nashik, Maharashtra';
  const openWeatherKey = process.env['OPENWEATHER_API_KEY']?.trim();

  // 1. Try OpenWeatherMap if OPENWEATHER_API_KEY is configured in environment
  if (openWeatherKey) {
    try {
      const url = new URL('https://api.openweathermap.org/data/2.5/weather');
      url.searchParams.set('q', location);
      url.searchParams.set('units', 'metric');
      url.searchParams.set('appid', openWeatherKey);

      const resp = await fetch(url.toString(), { signal: AbortSignal.timeout(6000) });
      if (resp.ok) {
        const data = (await resp.json()) as {
          name?: string;
          main?: { temp?: number; humidity?: number };
          wind?: { speed?: number };
          weather?: Array<{ description?: string }>;
          clouds?: { all?: number };
          rain?: { '1h'?: number };
        };

        const tempC = Math.round((data.main?.temp ?? 25) * 10) / 10;
        const humidityPct = Math.round(data.main?.humidity ?? 65);
        const windSpeedKmh = Math.round((data.wind?.speed ?? 3) * 3.6 * 10) / 10;
        const rainProbabilityPct = data.rain?.['1h']
          ? Math.min(95, 65 + Math.round(data.rain['1h'] * 10))
          : Math.min(75, Math.round((data.clouds?.all ?? 25) * 0.6));
        const rawCond = data.weather?.[0]?.description ?? 'Partly Cloudy';
        const condition = rawCond.replace(/\b\w/g, (c) => c.toUpperCase());

        const advice = buildAgronomicWeatherAdvice(
          tempC,
          humidityPct,
          rainProbabilityPct,
          windSpeedKmh,
        );

        return {
          location: data.name || location,
          temperatureC: tempC,
          humidityPct,
          rainProbabilityPct,
          windSpeedKmh,
          condition,
          ...advice,
          dataSource: 'openweathermap_live',
          sourceLabel: 'OpenWeatherMap Live Feed',
          observedAt: new Date().toISOString(),
        };
      }
    } catch (error) {
      console.warn('[Weather] OpenWeatherMap fetch failed, attempting Open-Meteo:', error);
    }
  }

  // 2. Try Open-Meteo Public API (legitimate meteorological feed, no API key needed)
  try {
    const cityOnly = location.split(',')[0].trim();
    const geoUrl = new URL('https://geocoding-api.open-meteo.com/v1/search');
    geoUrl.searchParams.set('name', cityOnly);
    geoUrl.searchParams.set('count', '1');
    geoUrl.searchParams.set('language', 'en');
    geoUrl.searchParams.set('format', 'json');

    const geoRes = await fetch(geoUrl.toString(), { signal: AbortSignal.timeout(5000) });
    if (geoRes.ok) {
      const geoJson = (await geoRes.json()) as {
        results?: Array<{
          name: string;
          admin1?: string;
          country?: string;
          latitude: number;
          longitude: number;
        }>;
      };
      const place = geoJson.results?.[0];
      if (place) {
        const forecastUrl = new URL('https://api.open-meteo.com/v1/forecast');
        forecastUrl.searchParams.set('latitude', String(place.latitude));
        forecastUrl.searchParams.set('longitude', String(place.longitude));
        forecastUrl.searchParams.set(
          'current',
          'temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code',
        );
        forecastUrl.searchParams.set('hourly', 'precipitation_probability');
        forecastUrl.searchParams.set('forecast_days', '1');

        const wRes = await fetch(forecastUrl.toString(), {
          signal: AbortSignal.timeout(5000),
        });
        if (wRes.ok) {
          const wJson = (await wRes.json()) as {
            current?: {
              temperature_2m?: number;
              relative_humidity_2m?: number;
              wind_speed_10m?: number;
              weather_code?: number;
            };
            hourly?: {
              precipitation_probability?: number[];
            };
          };

          const tempC = Math.round((wJson.current?.temperature_2m ?? 26) * 10) / 10;
          const humidityPct = Math.round(wJson.current?.relative_humidity_2m ?? 65);
          const windSpeedKmh = Math.round((wJson.current?.wind_speed_10m ?? 10) * 10) / 10;
          const probs = wJson.hourly?.precipitation_probability ?? [20];
          const rainProbabilityPct = Math.round(Math.max(...probs.slice(0, 6)));
          const condition = decodeWmoWeatherCode(wJson.current?.weather_code ?? 1);
          const advice = buildAgronomicWeatherAdvice(
            tempC,
            humidityPct,
            rainProbabilityPct,
            windSpeedKmh,
          );

          const formattedLocation = [place.name, place.admin1]
            .filter(Boolean)
            .join(', ');

          return {
            location: formattedLocation || location,
            temperatureC: tempC,
            humidityPct,
            rainProbabilityPct,
            windSpeedKmh,
            condition,
            ...advice,
            dataSource: 'open_meteo_live',
            sourceLabel: 'Open-Meteo Public Meteorological Feed',
            observedAt: new Date().toISOString(),
          };
        }
      }
    }
  } catch (error) {
    console.warn('[Weather] Open-Meteo unavailable, using clearly labelled Sample Mode:', error);
  }

  // 3. Clearly labelled Sample / Demo Mode fallback (never pretends to be live)
  const key = location.toLowerCase().split(',')[0].trim();
  const sample = SAMPLE_PROFILES[key] ?? SAMPLE_PROFILES['nashik'];
  const advice = buildAgronomicWeatherAdvice(
    sample.temp,
    sample.humidity,
    sample.rain,
    sample.wind,
  );

  return {
    location,
    temperatureC: sample.temp,
    humidityPct: sample.humidity,
    rainProbabilityPct: sample.rain,
    windSpeedKmh: sample.wind,
    condition: sample.condition,
    ...advice,
    dataSource: 'sample_demo',
    sourceLabel:
      'Sample Weather Mode (Configure OPENWEATHER_API_KEY for live OpenWeatherMap data)',
    observedAt: new Date().toISOString(),
  };
}
