export type PlayerSettings = {
  color: string;
  autoplay: boolean;
  smart_progress: boolean;
  hide_controls: boolean;
  aspect?: "16:9" | "9:16";
  overlay_title?: string;
  overlay_subtitle?: string;
  cta: {
    enabled: boolean;
    text: string;
    url: string;
    at_seconds: number;
  };
};

export type Video = {
  id: string;
  title: string;
  storage_path: string;
  poster_path: string | null;
  duration: number | null;
  settings: PlayerSettings;
  created_at: string;
};

export type Stats = {
  views: number;
  plays: number;
  unmutes: number;
  cta_clicks: number;
  completes: number;
  avg_watch_seconds: number;
  retention: { s: number; n: number }[];
  daily: { day: string; views: number; plays: number; cta: number }[];
};

export const DEFAULT_SETTINGS: PlayerSettings = {
  color: "#e11d48",
  autoplay: true,
  smart_progress: true,
  hide_controls: true,
  aspect: "16:9",
  overlay_title: "O seu vídeo já começou",
  overlay_subtitle: "Clique para ouvir",
  cta: { enabled: false, text: "Quero garantir a minha vaga", url: "", at_seconds: 60 },
};

export function withDefaults(s: Partial<PlayerSettings> | null | undefined): PlayerSettings {
  return {
    ...DEFAULT_SETTINGS,
    ...(s ?? {}),
    cta: { ...DEFAULT_SETTINGS.cta, ...(s?.cta ?? {}) },
  };
}

export function formatTime(sec: number) {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const h = Math.floor(m / 60);
  const pad = (n: number) => String(n).padStart(2, "0");
  return h > 0 ? `${h}:${pad(m % 60)}:${pad(s % 60)}` : `${m}:${pad(s % 60)}`;
}
