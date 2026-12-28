import {
  Cloud,
  CloudFog,
  CloudRain,
  CloudLightning,
  Moon,
  Pause,
  Play,
  Settings,
  Sun,
  Sunrise,
  Sunset,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  type AudioSettings,
  formatGameClock,
  getTimePhaseLabel,
  type MusicTrackId,
  TIME_PRESETS,
  WEATHER_OPTIONS,
  type WeatherKind,
} from '../../game/environment/worldEnv';

interface EnvironmentSettingsPanelProps {
  open: boolean;
  onToggleOpen: () => void;
  clockHours: number;
  clockPaused: boolean;
  clockSpeedMode: 'slow' | 'normal' | 'fast';
  weather: WeatherKind;
  audioSettings: AudioSettings;
  onSetClockHours: (h: number) => void;
  onToggleClockPaused: () => void;
  onSetClockSpeedMode: (mode: 'slow' | 'normal' | 'fast') => void;
  onSetWeather: (w: WeatherKind) => void;
  onUpdateAudio: (patch: Partial<AudioSettings>) => void;
}

function WeatherIcon({ weather, className }: { weather: WeatherKind; className?: string }) {
  if (weather === 'cloudy') return <Cloud className={className} />;
  if (weather === 'light_rain') return <CloudRain className={className} />;
  if (weather === 'heavy_rain') return <CloudLightning className={className} />;
  if (weather === 'foggy_morning') return <CloudFog className={className} />;
  return <Sun className={className} />;
}

function PhaseIcon({ hours, className }: { hours: number; className?: string }) {
  const phase = getTimePhaseLabel(hours);
  if (phase === 'Night') return <Moon className={className} />;
  if (phase === 'Sunrise') return <Sunrise className={className} />;
  if (phase === 'Sunset') return <Sunset className={className} />;
  return <Sun className={className} />;
}

function SliderRow({
  label,
  value,
  onChange,
  disabled,
}: {
  label: string;
  value: number;
  onChange: (val: number) => void;
  disabled?: boolean;
}) {
  return (
    <label className="flex items-center justify-between gap-3 text-[11px] text-stone-200">
      <span className="w-24 shrink-0 text-stone-300">{label}</span>
      <input
        type="range"
        min={0}
        max={100}
        value={Math.round(value * 100)}
        disabled={disabled}
        onChange={(e) => onChange(Number(e.target.value) / 100)}
        className="h-1.5 flex-1 cursor-pointer appearance-none rounded-lg bg-white/15 accent-amber-400 disabled:opacity-40"
      />
      <span className="w-8 shrink-0 text-right font-mono text-[10px] text-stone-400">
        {Math.round(value * 100)}%
      </span>
    </label>
  );
}

/** Compact live clock + weather badge that opens the full Time, Weather & Audio Settings panel. */
export function EnvironmentClockChip({
  clockHours,
  weather,
  muted,
  onOpenSettings,
  onToggleMute,
}: {
  clockHours: number;
  weather: WeatherKind;
  muted: boolean;
  onOpenSettings: () => void;
  onToggleMute: () => void;
}) {
  const activeWeather = WEATHER_OPTIONS.find((w) => w.id === weather)?.shortLabel ?? 'Clear';
  return (
    <div className="pointer-events-auto mt-1 flex items-center gap-1">
      <button
        type="button"
        onClick={onOpenSettings}
        title="Time, Weather & Audio Settings"
        className="flex items-center gap-1.5 rounded-md border border-white/15 bg-[#161512]/82 px-2 py-1 text-[10px] sm:text-[11px] font-medium text-stone-100 transition-colors hover:bg-[#2a2722]"
      >
        <PhaseIcon hours={clockHours} className="h-3.5 w-3.5 text-amber-300" />
        <span className="font-mono">{formatGameClock(clockHours)}</span>
        <span className="text-stone-400" aria-hidden="true">
          ·
        </span>
        <WeatherIcon weather={weather} className="h-3.5 w-3.5 text-sky-300" />
        <span className="hidden sm:inline text-stone-200">{activeWeather}</span>
        <Settings className="ml-0.5 h-3 w-3 text-stone-400" />
      </button>

      <button
        type="button"
        onClick={onToggleMute}
        aria-label={muted ? 'Unmute audio' : 'Mute audio'}
        title={muted ? 'Unmute audio' : 'Mute audio'}
        className="flex h-6.5 w-6.5 items-center justify-center rounded-md border border-white/15 bg-[#161512]/82 text-stone-200 transition-colors hover:bg-[#2a2722]"
      >
        {muted ? (
          <VolumeX className="h-3.5 w-3.5 text-rose-400" />
        ) : (
          <Volume2 className="h-3.5 w-3.5 text-amber-300" />
        )}
      </button>
    </div>
  );
}

export function EnvironmentSettingsPanel({
  open,
  onToggleOpen,
  clockHours,
  clockPaused,
  clockSpeedMode,
  weather,
  audioSettings,
  onSetClockHours,
  onToggleClockPaused,
  onSetClockSpeedMode,
  onSetWeather,
  onUpdateAudio,
}: EnvironmentSettingsPanelProps) {
  if (!open) return null;

  return (
    <div
      className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-black/55 p-3"
      onClick={onToggleOpen}
    >
      <div
        role="dialog"
        aria-label="Time, Weather and Audio Settings"
        onClick={(e) => e.stopPropagation()}
        className="max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-xl border border-white/15 bg-[#181714]/96 p-4 text-stone-100 shadow-2xl"
      >
        {/* Header */}
        <div className="mb-3 flex items-center justify-between border-b border-white/10 pb-2">
          <div className="flex items-center gap-2">
            <Settings className="h-4 w-4 text-amber-300" />
            <h2 className="text-sm font-bold tracking-wide text-[#fdf9f0]">
              Time, Weather &amp; Audio
            </h2>
          </div>
          <button
            type="button"
            onClick={onToggleOpen}
            aria-label="Close settings"
            className="rounded-md p-1 text-stone-400 hover:bg-white/10 hover:text-stone-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* 1. 24-Hour Time Controls */}
        <section className="mb-3.5">
          <div className="mb-1.5 flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-amber-300">
              Game Clock
            </span>
            <span className="flex items-center gap-1.5 font-mono text-xs text-stone-200">
              <PhaseIcon hours={clockHours} className="h-3.5 w-3.5 text-amber-300" />
              {formatGameClock(clockHours)} · {getTimePhaseLabel(clockHours)}
            </span>
          </div>

          <input
            type="range"
            min={0}
            max={1439}
            value={Math.floor((((clockHours % 24) + 24) % 24) * 60)}
            onChange={(e) => onSetClockHours(Number(e.target.value) / 60)}
            className="mb-2 h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-white/15 accent-amber-400"
          />

          <div className="mb-2 flex flex-wrap gap-1.5">
            {TIME_PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => onSetClockHours(p.hours)}
                className="flex-1 rounded-md bg-white/10 px-2 py-1 text-[11px] font-medium text-stone-100 transition-colors hover:bg-amber-500/80 hover:text-stone-950"
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="flex items-center justify-between gap-2 text-[11px]">
            <button
              type="button"
              onClick={onToggleClockPaused}
              className="flex items-center gap-1 rounded-md bg-white/10 px-2.5 py-1 font-medium text-stone-100 hover:bg-white/20"
            >
              {clockPaused ? (
                <>
                  <Play className="h-3 w-3 text-emerald-300" />
                  <span>Resume Cycle</span>
                </>
              ) : (
                <>
                  <Pause className="h-3 w-3 text-amber-300" />
                  <span>Pause Clock</span>
                </>
              )}
            </button>
            <div className="flex items-center gap-1">
              {(['slow', 'normal', 'fast'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => onSetClockSpeedMode(m)}
                  className={`rounded px-2 py-1 text-[10px] font-semibold capitalize transition-colors ${
                    clockSpeedMode === m
                      ? 'bg-amber-500 text-stone-950'
                      : 'bg-white/10 text-stone-300 hover:bg-white/20'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* 2. Weather Selector */}
        <section className="mb-3.5 border-t border-white/10 pt-3">
          <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-sky-300">
            Weather
          </div>
          <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-5">
            {WEATHER_OPTIONS.map((w) => {
              const active = weather === w.id;
              return (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => onSetWeather(w.id)}
                  className={`flex flex-col items-center gap-1 rounded-md border px-2 py-1.5 text-[10px] font-medium transition-colors ${
                    active
                      ? 'border-sky-300/70 bg-sky-500/25 text-sky-100'
                      : 'border-white/10 bg-white/5 text-stone-300 hover:bg-white/12'
                  }`}
                >
                  <WeatherIcon weather={w.id} className="h-3.5 w-3.5" />
                  <span className="truncate">{w.shortLabel}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* 3. Audio Mixer (saved in localStorage) */}
        <section className="border-t border-white/10 pt-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-300">
              Audio Settings
            </span>
            <button
              type="button"
              onClick={() => onUpdateAudio({ muted: !audioSettings.muted })}
              className={`flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-semibold transition-colors ${
                audioSettings.muted
                  ? 'bg-rose-500/30 text-rose-200 ring-1 ring-rose-400/50'
                  : 'bg-white/10 text-stone-200 hover:bg-white/20'
              }`}
            >
              {audioSettings.muted ? (
                <>
                  <VolumeX className="h-3 w-3" />
                  <span>Muted</span>
                </>
              ) : (
                <>
                  <Volume2 className="h-3 w-3" />
                  <span>Sound On</span>
                </>
              )}
            </button>
          </div>

          <div className="space-y-2">
            <SliderRow
              label="Master"
              value={audioSettings.master}
              disabled={audioSettings.muted}
              onChange={(v) => onUpdateAudio({ master: v })}
            />
            <SliderRow
              label="Environment"
              value={audioSettings.environment}
              disabled={audioSettings.muted}
              onChange={(v) => onUpdateAudio({ environment: v })}
            />
            <SliderRow
              label="Vehicle"
              value={audioSettings.vehicle}
              disabled={audioSettings.muted}
              onChange={(v) => onUpdateAudio({ vehicle: v })}
            />
            <SliderRow
              label="Music"
              value={audioSettings.music}
              disabled={audioSettings.muted || audioSettings.musicTrack === 'off'}
              onChange={(v) => onUpdateAudio({ music: v })}
            />
          </div>

          {/* Optional original ambient soundtrack selector */}
          <div className="mt-2.5 flex items-center justify-between gap-2 text-[11px]">
            <span className="text-stone-300">Ambient Music</span>
            <div className="flex gap-1">
              {(
                [
                  { id: 'off', label: 'Off' },
                  { id: 'breeze', label: 'Breeze' },
                  { id: 'evening', label: 'Evening' },
                ] as Array<{ id: MusicTrackId; label: string }>
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onUpdateAudio({ musicTrack: t.id })}
                  className={`rounded px-2 py-0.5 text-[10px] font-semibold transition-colors ${
                    audioSettings.musicTrack === t.id
                      ? 'bg-emerald-500 text-stone-950'
                      : 'bg-white/10 text-stone-300 hover:bg-white/20'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
