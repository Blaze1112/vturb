"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { SUPABASE_KEY, SUPABASE_URL } from "@/lib/config";
import type { PlayerSettings } from "@/lib/types";

type Phase = "idle" | "muted" | "resume" | "playing" | "paused" | "ended";

type Props = {
  videoId: string;
  src: string;
  poster?: string;
  settings: PlayerSettings;
  /** Dashboard preview: no tracking, no saved position. */
  preview?: boolean;
  /** Query string of the sales page (passed by embed.js), appended to the CTA link. */
  parentQuery?: string;
  referrer?: string;
  /** Fill the parent box (the embed iframe) instead of keeping the aspect ratio. */
  fill?: boolean;
};

function storage() {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function randomId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

function ctaHref(url: string, parentQuery?: string) {
  if (!url) return "#";
  try {
    const u = new URL(url);
    const pq = new URLSearchParams(parentQuery ?? "");
    pq.forEach((v, k) => {
      if (!u.searchParams.has(k)) u.searchParams.set(k, v);
    });
    return u.toString();
  } catch {
    return url;
  }
}

export default function Player({ videoId, src, poster, settings, preview, parentQuery, referrer, fill }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const [phase, setPhase] = useState<Phase>(settings.autoplay ? "muted" : "idle");
  const [progress, setProgress] = useState(0);
  const [ctaVisible, setCtaVisible] = useState(false);
  const sessionRef = useRef<string>("");
  const sentRef = useRef<Set<string>>(new Set());
  const lastSaveRef = useRef(0);
  const ctaPostedRef = useRef(false);
  const color = settings.color || "#e11d48";
  const keyPos = `vsl:${videoId}:t`;
  const keyCta = `vsl:${videoId}:cta`;

  const track = useCallback(
    (type: string, second = 0) => {
      if (preview) return;
      const dedupe = `${type}:${second}`;
      if (sentRef.current.has(dedupe)) return;
      sentRef.current.add(dedupe);
      const utm: Record<string, string> = {};
      new URLSearchParams(parentQuery ?? "").forEach((v, k) => {
        if (k.startsWith("utm_") || ["src", "sck", "fbclid", "gclid"].includes(k)) utm[k] = v.slice(0, 200);
      });
      fetch(`${SUPABASE_URL}/rest/v1/rpc/vsl_track`, {
        method: "POST",
        keepalive: true,
        headers: { "Content-Type": "application/json", apikey: SUPABASE_KEY },
        body: JSON.stringify({
          p_video_id: videoId,
          p_session_id: sessionRef.current,
          p_type: type,
          p_second: Math.floor(second),
          p_referrer: referrer || null,
          p_utm: Object.keys(utm).length ? utm : null,
        }),
      }).catch(() => {});
    },
    [preview, parentQuery, referrer, videoId],
  );

  const showCta = useCallback(() => {
    setCtaVisible(true);
    if (!ctaPostedRef.current) {
      ctaPostedRef.current = true;
      if (!preview) storage()?.setItem(keyCta, "1");
      window.parent?.postMessage({ type: "vsl:cta", id: videoId }, "*");
    }
  }, [keyCta, preview, videoId]);

  // Session id + view + muted autoplay
  useEffect(() => {
    const st = storage();
    const sidKey = `vsl:${videoId}:sid`;
    let sid = preview ? "preview" : st?.getItem(sidKey);
    if (!sid) {
      sid = randomId();
      st?.setItem(sidKey, sid);
    }
    sessionRef.current = sid;
    track("view");
    window.parent?.postMessage({ type: "vsl:ready", id: videoId, aspect: settings.aspect ?? "16:9" }, "*");
    // Returning visitor who already reached the pitch: show the button again.
    if (!preview && settings.cta.enabled && st?.getItem(keyCta) === "1") window.setTimeout(showCta, 0);

    const v = videoRef.current;
    if (v && settings.autoplay) {
      v.muted = true;
      v.play().catch(() => setPhase("idle"));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const startWithSound = (from: number) => {
    const v = videoRef.current;
    if (!v) return;
    const wasMuted = v.muted;
    v.currentTime = from;
    v.muted = false;
    v.play().catch(() => {});
    setPhase("playing");
    track("play");
    if (wasMuted) track("unmute");
  };

  const onOverlayClick = () => {
    const v = videoRef.current;
    if (!v) return;
    const saved = preview ? 0 : Number(storage()?.getItem(keyPos) || 0);
    if (saved > 10 && (!v.duration || saved < v.duration - 5)) {
      v.pause();
      setPhase("resume");
    } else {
      startWithSound(0);
    }
  };

  const togglePause = () => {
    const v = videoRef.current;
    if (!v) return;
    if (phase === "playing") {
      v.pause();
      setPhase("paused");
    } else if (phase === "paused") {
      v.play().catch(() => {});
      setPhase("playing");
    }
  };

  const onTimeUpdate = () => {
    const v = videoRef.current;
    if (!v) return;
    const t = v.currentTime;
    const d = v.duration || 0;
    setProgress(d ? t / d : 0);
    if (phase !== "playing" && phase !== "paused") return;
    if (settings.cta.enabled && t >= settings.cta.at_seconds) showCta();
    track("progress", Math.floor(t / 5) * 5);
    if (!preview && Date.now() - lastSaveRef.current > 2000) {
      lastSaveRef.current = Date.now();
      storage()?.setItem(keyPos, String(Math.floor(t)));
    }
  };

  const onEnded = () => {
    if (phase === "muted") {
      // muted autoplay loops until the visitor turns the sound on
      videoRef.current?.play().catch(() => {});
      return;
    }
    setPhase("ended");
    track("complete", Math.floor(videoRef.current?.duration || 0));
    storage()?.removeItem(keyPos);
    if (settings.cta.enabled) showCta();
  };

  const fullscreen = () => {
    const el = wrapRef.current;
    if (!el) return;
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    else if (el.requestFullscreen) el.requestFullscreen().catch(() => {});
    else (videoRef.current as HTMLVideoElement & { webkitEnterFullscreen?: () => void })?.webkitEnterFullscreen?.();
  };

  // Smart progress: runs fast at the start, slower towards the end.
  const shown = settings.smart_progress ? 1 - Math.pow(1 - progress, 2) : progress;
  const nativeControls = !settings.hide_controls && (phase === "playing" || phase === "paused");
  const vertical = settings.aspect === "9:16";

  return (
    <div
      ref={wrapRef}
      className="relative w-full bg-black overflow-hidden select-none"
      style={fill ? { height: "100%" } : { aspectRatio: vertical ? "9 / 16" : "16 / 9" }}
    >
      <video
        ref={videoRef}
        src={src}
        poster={poster}
        playsInline
        preload="metadata"
        controls={nativeControls}
        controlsList="nodownload noplaybackrate"
        disablePictureInPicture
        onContextMenu={(e) => e.preventDefault()}
        onTimeUpdate={onTimeUpdate}
        onEnded={onEnded}
        onClick={nativeControls ? undefined : togglePause}
        loop={false}
        className="absolute inset-0 w-full h-full object-contain"
      />

      {(phase === "muted" || phase === "idle") && (
        <button
          type="button"
          onClick={onOverlayClick}
          className="absolute inset-0 flex items-center justify-center bg-black/30 cursor-pointer"
          aria-label="Ativar som e assistir"
        >
          <div
            className="flex flex-col items-center gap-3 rounded-2xl px-6 py-5 text-white shadow-2xl animate-pulse-soft"
            style={{ background: color }}
          >
            <div className="text-sm sm:text-lg font-bold text-center leading-tight">
              {phase === "muted" ? settings.overlay_title || "O seu vídeo já começou" : "Clique para assistir"}
            </div>
            {phase === "muted" ? (
              <svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="currentColor" />
                <line x1="23" y1="9" x2="17" y2="15" />
                <line x1="17" y1="9" x2="23" y2="15" />
              </svg>
            ) : (
              <svg width="56" height="56" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
                <polygon points="6 4 20 12 6 20 6 4" />
              </svg>
            )}
            {phase === "muted" && (
              <div className="text-xs sm:text-base font-semibold">{settings.overlay_subtitle || "Clique para ouvir"}</div>
            )}
          </div>
        </button>
      )}

      {phase === "resume" && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-black/75 text-white p-4">
          <div className="text-base sm:text-xl font-bold text-center">Já começou a assistir este vídeo</div>
          <div className="flex flex-col sm:flex-row gap-3">
            <button
              type="button"
              className="rounded-lg px-5 py-3 font-semibold text-white"
              style={{ background: color }}
              onClick={() => startWithSound(Number(storage()?.getItem(keyPos) || 0))}
            >
              Continuar a assistir
            </button>
            <button type="button" className="rounded-lg px-5 py-3 font-semibold bg-white/15 hover:bg-white/25" onClick={() => startWithSound(0)}>
              Começar do início
            </button>
          </div>
        </div>
      )}

      {phase === "paused" && !nativeControls && (
        <button
          type="button"
          onClick={togglePause}
          className="absolute inset-0 flex items-center justify-center bg-black/50 text-white"
          aria-label="Continuar"
        >
          <span className="flex flex-col items-center gap-2">
            <span className="rounded-full p-5" style={{ background: color }}>
              <svg width="36" height="36" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
                <polygon points="7 4 20 12 7 20 7 4" />
              </svg>
            </span>
            <span className="font-semibold">Vídeo pausado. Clique para continuar</span>
          </span>
        </button>
      )}

      {phase === "ended" && (
        <button
          type="button"
          onClick={() => startWithSound(0)}
          className="absolute inset-0 flex items-center justify-center bg-black/60 text-white font-semibold"
        >
          Ver novamente
        </button>
      )}

      {ctaVisible && settings.cta.enabled && settings.cta.text && (
        <div className="absolute inset-x-0 bottom-6 sm:bottom-10 flex justify-center px-4 pointer-events-none">
          <a
            href={ctaHref(settings.cta.url, parentQuery)}
            target="_top"
            rel="noopener"
            onClick={(e) => {
              if (preview) e.preventDefault();
              track("cta_click", Math.floor(videoRef.current?.currentTime || 0));
            }}
            className="pointer-events-auto rounded-xl px-6 py-3 sm:px-8 sm:py-4 text-sm sm:text-xl font-extrabold text-white text-center shadow-2xl animate-cta"
            style={{ background: color }}
          >
            {settings.cta.text}
          </a>
        </div>
      )}

      {(phase === "playing" || phase === "paused") && !nativeControls && (
        <>
          <div className="absolute inset-x-0 bottom-0 h-1.5 bg-white/20 pointer-events-none">
            <div className="h-full transition-[width] duration-300 ease-linear" style={{ width: `${shown * 100}%`, background: color }} />
          </div>
          <button
            type="button"
            onClick={fullscreen}
            className="absolute right-2 bottom-3 rounded-md bg-black/50 p-1.5 text-white opacity-70 hover:opacity-100"
            aria-label="Ecrã inteiro"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
              <path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3" />
            </svg>
          </button>
        </>
      )}
    </div>
  );
}
