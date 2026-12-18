import { formatTime, type PlayerSettings, type Stats } from "@/lib/types";

function pct(a: number, b: number) {
  return b > 0 ? `${((a / b) * 100).toFixed(1)}%` : "—";
}

function Card({ label, value, sub }: { label: string; value: string | number; sub?: string }) {
  return (
    <div className="card p-4">
      <div className="text-xs uppercase tracking-wide text-zinc-400">{label}</div>
      <div className="mt-1 text-2xl font-bold tabular-nums">{value}</div>
      {sub && <div className="text-xs text-zinc-500 mt-0.5">{sub}</div>}
    </div>
  );
}

function RetentionChart({ data, plays, ctaAt }: { data: Stats["retention"]; plays: number; ctaAt?: number }) {
  const W = 800;
  const H = 260;
  const P = { l: 44, r: 12, t: 12, b: 28 };
  const maxS = data.length ? data[data.length - 1].s : 0;
  if (!plays || maxS <= 0) {
    return <div className="h-64 flex items-center justify-center text-sm text-zinc-500">Ainda não há plays suficientes para mostrar a retenção.</div>;
  }
  const x = (s: number) => P.l + (s / maxS) * (W - P.l - P.r);
  const y = (n: number) => P.t + (1 - Math.min(1, n / plays)) * (H - P.t - P.b);
  const line = data.map((d, i) => `${i ? "L" : "M"}${x(d.s).toFixed(1)},${y(d.n).toFixed(1)}`).join(" ");
  const area = `${line} L${x(maxS)},${y(0)} L${x(0)},${y(0)} Z`;
  const ticks = [0, 0.25, 0.5, 0.75, 1];

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" role="img" aria-label="Curva de retenção">
      {ticks.map((t) => (
        <g key={t}>
          <line x1={P.l} x2={W - P.r} y1={y(plays * t)} y2={y(plays * t)} stroke="#27272a" />
          <text x={P.l - 8} y={y(plays * t) + 4} textAnchor="end" fontSize="11" fill="#71717a">
            {t * 100}%
          </text>
        </g>
      ))}
      {ticks.map((t) => (
        <text key={`x${t}`} x={x(maxS * t)} y={H - 8} textAnchor="middle" fontSize="11" fill="#71717a">
          {formatTime(maxS * t)}
        </text>
      ))}
      <path d={area} fill="#e11d48" fillOpacity="0.15" />
      <path d={line} fill="none" stroke="#f43f5e" strokeWidth="2" />
      {ctaAt !== undefined && ctaAt <= maxS && (
        <g>
          <line x1={x(ctaAt)} x2={x(ctaAt)} y1={P.t} y2={H - P.b} stroke="#facc15" strokeDasharray="4 4" />
          <text x={x(ctaAt) + 4} y={P.t + 12} fontSize="11" fill="#facc15">
            Pitch
          </text>
        </g>
      )}
    </svg>
  );
}

export default function StatsPanel({ stats, duration, ctaAt }: { stats: Stats; duration: number; ctaAt: PlayerSettings["cta"] }) {
  const atPitch = ctaAt.enabled ? stats.retention.filter((r) => r.s <= ctaAt.at_seconds).pop() : undefined;

  return (
    <div className="space-y-5">
      <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">
        <Card label="Visualizações" value={stats.views} sub="Visitantes únicos que viram o player" />
        <Card label="Plays" value={stats.plays} sub={`Taxa de play ${pct(stats.plays, stats.views)}`} />
        <Card label="Tempo médio" value={formatTime(stats.avg_watch_seconds)} sub={duration ? `de ${formatTime(duration)}` : undefined} />
        <Card label="Cliques no botão" value={stats.cta_clicks} sub={`${pct(stats.cta_clicks, stats.plays)} de quem deu play`} />
      </div>
      <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">
        <Card label="Ativaram o som" value={stats.unmutes} />
        <Card label="Viram até ao fim" value={stats.completes} sub={pct(stats.completes, stats.plays)} />
        <Card label="Chegaram ao pitch" value={atPitch ? atPitch.n : "—"} sub={atPitch ? pct(atPitch.n, stats.plays) : "Active o botão para medir"} />
        <Card label="Engajamento" value={duration ? pct(stats.avg_watch_seconds, duration) : "—"} sub="Tempo médio ÷ duração" />
      </div>

      <div className="card p-4">
        <h2 className="font-semibold mb-3">Retenção</h2>
        <RetentionChart data={stats.retention} plays={stats.plays} ctaAt={ctaAt.enabled ? ctaAt.at_seconds : undefined} />
      </div>

      <div className="card p-4 overflow-x-auto">
        <h2 className="font-semibold mb-3">Por dia</h2>
        {stats.daily.length === 0 ? (
          <p className="text-sm text-zinc-500">Sem dados neste período.</p>
        ) : (
          <table className="w-full text-sm">
            <thead className="text-zinc-400 text-left">
              <tr>
                <th className="py-2 font-medium">Dia</th>
                <th className="py-2 font-medium text-right">Visualizações</th>
                <th className="py-2 font-medium text-right">Plays</th>
                <th className="py-2 font-medium text-right">Taxa de play</th>
                <th className="py-2 font-medium text-right">Cliques</th>
              </tr>
            </thead>
            <tbody className="tabular-nums">
              {[...stats.daily].reverse().map((d) => (
                <tr key={d.day} className="border-t border-zinc-800">
                  <td className="py-2">{new Date(d.day).toLocaleDateString("pt-PT")}</td>
                  <td className="py-2 text-right">{d.views}</td>
                  <td className="py-2 text-right">{d.plays}</td>
                  <td className="py-2 text-right">{pct(d.plays, d.views)}</td>
                  <td className="py-2 text-right">{d.cta}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
