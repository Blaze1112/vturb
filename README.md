# VSL Player

Player de vídeo para páginas de vendas (VSL), com autoplay silencioso, barra de progresso inteligente,
botão de compra no momento do pitch e analytics de retenção. Next.js 16 + Supabase, publicado na Vercel.

## Como funciona

| Parte | Onde |
|---|---|
| Painel (login, upload, editor, analytics) | `src/app/dashboard`, `src/components` |
| Player incorporável | `src/app/e/[id]` (página que vai dentro do iframe) + `src/components/Player.tsx` |
| Script para a página de vendas | `public/embed.js` |
| Base de dados | Supabase, schema `vsl` (tabelas `videos`, `events`), acessível só por funções `public.vsl_*` |
| Ficheiros de vídeo | Supabase Storage, bucket público `vsl-videos` (pasta por utilizador) |

Código para colar na página de vendas:

```html
<div data-vsl-id="ID_DO_VIDEO"></div>
<script src="https://SEU-DOMINIO/embed.js"></script>

<!-- opcional: só aparece quando o vídeo chega ao tempo do botão -->
<div data-vsl-delay="ID_DO_VIDEO">…botão de compra…</div>
```

Os parâmetros da URL da página de vendas (utm_*, src, sck, fbclid, gclid) ficam registados nos eventos
e são acrescentados ao link do botão.

## Desenvolvimento

```bash
npm install
cp .env.example .env.local   # preencher com o URL e a publishable key do Supabase
npm run dev
```

## Variáveis de ambiente

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`

## Limites actuais

- Upload até 50 MB por vídeo (limite do plano gratuito do Supabase).
- O vídeo é servido directamente do Supabase Storage (MP4 progressivo). Para muito tráfego, migrar para
  um serviço de streaming HLS (Bunny Stream, Mux, Cloudflare Stream).
