import Link from "next/link";
import { notFound } from "next/navigation";
import Editor from "@/components/Editor";
import StatsPanel from "@/components/StatsPanel";
import { publicUrl } from "@/lib/config";
import { createClient } from "@/lib/supabase/server";
import { withDefaults, type Stats, type Video } from "@/lib/types";

const RANGES = [7, 30, 90];

export default async function VideoPage({ params, searchParams }: PageProps<"/dashboard/v/[id]">) {
  const { id } = await params;
  const sp = await searchParams;
  const days = RANGES.includes(Number(sp.days)) ? Number(sp.days) : 30;
  const tab = sp.tab === "stats" ? "stats" : "editor";

  const supabase = await createClient();
  const { data } = await supabase.rpc("vsl_get_video", { p_id: id });
  const video = data as Video | null;
  if (!video) notFound();

  let stats: Stats | null = null;
  if (tab === "stats") {
    const { data: s } = await supabase.rpc("vsl_stats", { p_id: id, p_days: days });
    stats = s as Stats;
  }

  const tabClass = (t: string) =>
    `px-4 py-2 text-sm font-medium rounded-lg ${tab === t ? "bg-zinc-800 text-white" : "text-zinc-400 hover:text-zinc-200"}`;

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2 text-sm text-zinc-400">
        <Link href="/dashboard" className="hover:text-zinc-200">
          Vídeos
        </Link>
        <span>/</span>
        <span className="text-zinc-200 truncate">{video.title}</span>
      </div>
      <div className="flex gap-2">
        <Link href={`/dashboard/v/${id}`} className={tabClass("editor")}>
          Player
        </Link>
        <Link href={`/dashboard/v/${id}?tab=stats`} className={tabClass("stats")}>
          Analytics
        </Link>
      </div>

      {tab === "editor" ? (
        <Editor
          video={{ ...video, settings: withDefaults(video.settings) }}
          src={publicUrl(video.storage_path)!}
          poster={publicUrl(video.poster_path)}
        />
      ) : (
        <>
          <div className="flex gap-2">
            {RANGES.map((d) => (
              <Link
                key={d}
                href={`/dashboard/v/${id}?tab=stats&days=${d}`}
                className={`px-3 py-1 rounded-md text-xs border ${d === days ? "border-rose-500 text-rose-300" : "border-zinc-700 text-zinc-400"}`}
              >
                {d} dias
              </Link>
            ))}
          </div>
          {stats && <StatsPanel stats={stats} duration={Number(video.duration) || 0} ctaAt={withDefaults(video.settings).cta} />}
        </>
      )}
    </div>
  );
}
