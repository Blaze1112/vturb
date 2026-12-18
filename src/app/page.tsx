import Link from "next/link";

const features = [
  ["Autoplay silencioso", "O vídeo começa sozinho em mudo, com um aviso grande para ativar o som. Ao clicar, recomeça do início."],
  ["Barra de progresso inteligente", "Avança mais depressa no início e abranda no fim, para o vídeo parecer mais curto."],
  ["Botão no pitch", "O botão de compra aparece no segundo que escolher, dentro do vídeo e na página de vendas."],
  ["Retenção por segundo", "Veja onde as pessoas saem do vídeo, a taxa de play e os cliques no botão."],
  ["UTMs preservadas", "Os parâmetros da página de vendas passam para o link do botão e ficam registados."],
  ["Continuar a assistir", "Quem volta à página pode retomar onde parou."],
];

export default function Home() {
  return (
    <main className="min-h-screen">
      <header className="mx-auto max-w-6xl flex items-center justify-between p-4">
        <div className="text-xl font-bold">
          VSL<span className="text-rose-500">Player</span>
        </div>
        <Link href="/dashboard" className="btn-primary">
          Entrar
        </Link>
      </header>
      <section className="mx-auto max-w-4xl px-4 pt-16 pb-12 text-center">
        <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight">
          O player feito para <span className="text-rose-500">vender</span>
        </h1>
        <p className="mt-5 text-lg text-zinc-400">
          Hospede a sua VSL, cole uma linha de código na página de vendas e acompanhe a retenção segundo a segundo.
        </p>
        <Link href="/dashboard" className="btn-primary mt-8 px-6 py-3 text-base">
          Começar agora
        </Link>
      </section>
      <section className="mx-auto max-w-6xl grid gap-4 px-4 pb-20 sm:grid-cols-2 lg:grid-cols-3">
        {features.map(([t, d]) => (
          <div key={t} className="card p-5">
            <div className="font-semibold">{t}</div>
            <p className="mt-2 text-sm text-zinc-400">{d}</p>
          </div>
        ))}
      </section>
    </main>
  );
}
