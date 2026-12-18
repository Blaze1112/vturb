"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import Player from "@/components/Player";
import { createClient } from "@/lib/supabase/client";
import { BUCKET } from "@/lib/config";
import { formatTime, type PlayerSettings, type Video } from "@/lib/types";

type Props = { video: Video & { settings: PlayerSettings }; src: string; poster?: string };

function Toggle({ checked, onChange, label, hint }: { checked: boolean; onChange: (v: boolean) => void; label: string; hint?: string }) {
  return (
    <label className="flex items-start justify-between gap-4 cursor-pointer">
      <span>
        <span className="text-sm font-medium">{label}</span>
        {hint && <span className="block text-xs text-zinc-400">{hint}</span>}
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${checked ? "bg-rose-600" : "bg-zinc-700"}`}
      >
        <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-all ${checked ? "left-5" : "left-0.5"}`} />
      </button>
    </label>
  );
}

export default function Editor({ video, src, poster }: Props) {
  const router = useRouter();
  const [title, setTitle] = useState(video.title);
  const [s, setS] = useState<PlayerSettings>(video.settings);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState<string | null>(null);
  const origin = useSyncExternalStore(
    () => () => {},
    () => window.location.origin,
    () => "",
  );
  const [copied, setCopied] = useState<string | null>(null);

  const dirty = useMemo(
    () => title !== video.title || JSON.stringify(s) !== JSON.stringify(video.settings),
    [title, s, video.title, video.settings],
  );

  const set = <K extends keyof PlayerSettings>(k: K, v: PlayerSettings[K]) => setS((p) => ({ ...p, [k]: v }));
  const setCta = <K extends keyof PlayerSettings["cta"]>(k: K, v: PlayerSettings["cta"][K]) =>
    setS((p) => ({ ...p, cta: { ...p.cta, [k]: v } }));

  async function save() {
    setSaving(true);
    setSaved(null);
    const supabase = createClient();
    const { error } = await supabase.rpc("vsl_update_video", { p_id: video.id, p_title: title.trim() || "Sem título", p_settings: s });
    setSaving(false);
    if (error) setSaved(`Erro: ${error.message}`);
    else {
      setSaved("Guardado. As alterações já estão activas nas páginas de vendas.");
      router.refresh();
    }
  }

  async function remove() {
    if (!confirm("Apagar este vídeo e todas as estatísticas? Esta acção não pode ser desfeita.")) return;
    const supabase = createClient();
    const { data: path, error } = await supabase.rpc("vsl_delete_video", { p_id: video.id });
    if (error) return alert(error.message);
    if (path) await supabase.storage.from(BUCKET).remove([path as string]);
    router.replace("/dashboard");
    router.refresh();
  }

  const embedCode = `<div data-vsl-id="${video.id}"></div>\n<script src="${origin}/embed.js"></script>`;
  const delayCode = `<div data-vsl-delay="${video.id}">\n  <!-- o seu botão de compra / oferta aqui -->\n</div>`;

  function copy(text: string, key: string) {
    navigator.clipboard.writeText(text).then(() => {
      setCopied(key);
      setTimeout(() => setCopied(null), 1500);
    });
  }

  // Remount the preview when options that affect start-up change.
  const previewKey = `${s.autoplay}-${s.aspect}-${s.hide_controls}`;

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
      <div className="space-y-4 min-w-0">
        <div className={`card overflow-hidden ${s.aspect === "9:16" ? "max-w-sm mx-auto" : ""}`}>
          <Player key={previewKey} videoId={video.id} src={src} poster={poster} settings={s} preview />
        </div>
        <p className="text-xs text-zinc-500">
          Pré-visualização: não conta visualizações. O botão aparece aos {formatTime(s.cta.at_seconds)} de vídeo com som.
        </p>

        <div className="card p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Código para a página de vendas</h2>
            <button className="btn-ghost py-1 text-xs" onClick={() => copy(embedCode, "embed")}>
              {copied === "embed" ? "Copiado ✓" : "Copiar"}
            </button>
          </div>
          <pre className="text-xs bg-zinc-950 border border-zinc-800 rounded-lg p-3 overflow-x-auto whitespace-pre-wrap break-all">{embedCode}</pre>
          <div className="flex items-center justify-between pt-2">
            <h3 className="text-sm font-medium">Elementos que só aparecem no pitch (opcional)</h3>
            <button className="btn-ghost py-1 text-xs" onClick={() => copy(delayCode, "delay")}>
              {copied === "delay" ? "Copiado ✓" : "Copiar"}
            </button>
          </div>
          <pre className="text-xs bg-zinc-950 border border-zinc-800 rounded-lg p-3 overflow-x-auto whitespace-pre-wrap">{delayCode}</pre>
          <p className="text-xs text-zinc-400">
            Tudo o que estiver dentro deste bloco fica escondido até o vídeo chegar ao tempo do botão. Os parâmetros UTM da página são
            acrescentados automaticamente ao link do botão.
          </p>
          <a href={`/e/${video.id}`} target="_blank" className="text-xs text-rose-400 hover:underline">
            Abrir o player sozinho ↗
          </a>
        </div>
      </div>

      <div className="space-y-4">
        <div className="card p-4 space-y-4">
          <label className="block">
            <span className="text-sm font-medium">Título</span>
            <input className="input mt-1" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200} />
          </label>
          <label className="flex items-center justify-between gap-4">
            <span className="text-sm font-medium">Cor principal</span>
            <input type="color" value={s.color} onChange={(e) => set("color", e.target.value)} className="h-9 w-16 rounded cursor-pointer bg-transparent" />
          </label>
          <label className="block">
            <span className="text-sm font-medium">Formato</span>
            <select className="input mt-1" value={s.aspect ?? "16:9"} onChange={(e) => set("aspect", e.target.value as "16:9" | "9:16")}>
              <option value="16:9">Horizontal 16:9</option>
              <option value="9:16">Vertical 9:16 (mobile)</option>
            </select>
          </label>
        </div>

        <div className="card p-4 space-y-4">
          <Toggle checked={s.autoplay} onChange={(v) => set("autoplay", v)} label="Autoplay silencioso" hint="Começa em mudo com aviso para ativar o som" />
          {s.autoplay && (
            <div className="grid gap-2">
              <input className="input" value={s.overlay_title ?? ""} onChange={(e) => set("overlay_title", e.target.value)} placeholder="O seu vídeo já começou" />
              <input className="input" value={s.overlay_subtitle ?? ""} onChange={(e) => set("overlay_subtitle", e.target.value)} placeholder="Clique para ouvir" />
            </div>
          )}
          <Toggle checked={s.smart_progress} onChange={(v) => set("smart_progress", v)} label="Barra de progresso inteligente" hint="Mais rápida no início, mais lenta no fim" />
          <Toggle checked={s.hide_controls} onChange={(v) => set("hide_controls", v)} label="Esconder controlos" hint="Sem barra para avançar o vídeo" />
        </div>

        <div className="card p-4 space-y-3">
          <Toggle checked={s.cta.enabled} onChange={(v) => setCta("enabled", v)} label="Botão de chamada para acção" hint="Aparece no momento do pitch" />
          {s.cta.enabled && (
            <>
              <input className="input" value={s.cta.text} onChange={(e) => setCta("text", e.target.value)} placeholder="Texto do botão" maxLength={80} />
              <input className="input" value={s.cta.url} onChange={(e) => setCta("url", e.target.value)} placeholder="https://checkout..." type="url" />
              <label className="block">
                <span className="text-sm">Aparece aos (segundos): {formatTime(s.cta.at_seconds)}</span>
                <input
                  type="number"
                  min={0}
                  max={86400}
                  className="input mt-1"
                  value={s.cta.at_seconds}
                  onChange={(e) => setCta("at_seconds", Math.max(0, Number(e.target.value) || 0))}
                />
              </label>
            </>
          )}
        </div>

        <div className="flex gap-3">
          <button className="btn-primary flex-1" onClick={save} disabled={!dirty || saving}>
            {saving ? "A guardar…" : dirty ? "Guardar alterações" : "Tudo guardado"}
          </button>
          <button className="btn-ghost text-rose-300" onClick={remove}>
            Apagar
          </button>
        </div>
        {saved && <p className={`text-sm ${saved.startsWith("Erro") ? "text-rose-400" : "text-emerald-400"}`}>{saved}</p>}
      </div>
    </div>
  );
}
