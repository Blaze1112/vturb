import Link from "next/link";
import Uploader from "@/components/Uploader";
import { createClient } from "@/lib/supabase/server";
import { formatTime, type Video } from "@/lib/types";

export default async function DashboardPage() {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("vsl_list_videos");
  const videos = (data as Video[] | null) ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold">Os seus vídeos</h1>
          <p className="text-sm text-zinc-400">Carregue uma VSL, configure o player e cole o código na página de vendas.</p>
        </div>
      </div>

      <Uploader />

      {error && <p className="text-rose-400 text-sm">Erro ao carregar vídeos: {error.message}</p>}

      {videos.length === 0 ? (
        <div className="card p-10 text-center text-zinc-400">Ainda não tem vídeos. Carregue o primeiro acima.</div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {videos.map((v) => (
            <Link key={v.id} href={`/dashboard/v/${v.id}`} className="card p-4 hover:border-rose-500/60 transition-colors">
              <div className="flex items-center gap-3">
                <div
                  className="h-10 w-10 shrink-0 rounded-lg flex items-center justify-center"
                  style={{ background: v.settings?.color || "#e11d48" }}
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="white" aria-hidden>
                    <polygon points="7 4 20 12 7 20 7 4" />
                  </svg>
                </div>
                <div className="min-w-0">
                  <div className="font-semibold truncate">{v.title}</div>
                  <div className="text-xs text-zinc-400">
                    {v.duration ? formatTime(Number(v.duration)) : "—"} · {new Date(v.created_at).toLocaleDateString("pt-PT")}
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
