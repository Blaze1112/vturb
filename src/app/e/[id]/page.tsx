import { notFound } from "next/navigation";
import { createClient } from "@supabase/supabase-js";
import Player from "@/components/Player";
import { publicUrl, SUPABASE_KEY, SUPABASE_URL } from "@/lib/config";
import { withDefaults, type Video } from "@/lib/types";

export const dynamic = "force-dynamic";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function getPlayer(id: string) {
  if (!UUID.test(id)) return null;
  const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false } });
  const { data } = await supabase.rpc("vsl_get_player", { p_id: id });
  return (data as Video | null) ?? null;
}

export async function generateMetadata({ params }: PageProps<"/e/[id]">) {
  const { id } = await params;
  const v = await getPlayer(id);
  return { title: v?.title ?? "Vídeo", robots: { index: false } };
}

export default async function EmbedPage({ params, searchParams }: PageProps<"/e/[id]">) {
  const { id } = await params;
  const sp = await searchParams;
  const video = await getPlayer(id);
  if (!video) notFound();
  const q = typeof sp.q === "string" ? sp.q : "";
  const ref = typeof sp.ref === "string" ? sp.ref : "";

  return (
    <main className="fixed inset-0 bg-black flex items-center justify-center">
      <Player
        videoId={video.id}
        src={publicUrl(video.storage_path)!}
        poster={publicUrl(video.poster_path)}
        settings={withDefaults(video.settings)}
        parentQuery={q}
        referrer={ref}
        fill
      />
    </main>
  );
}
