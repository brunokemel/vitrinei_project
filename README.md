# Vitrineii Web

Frontend em React, Vite e TypeScript para catálogos digitais. A vitrine consulta a API de catálogo; o comerciante autentica pelo Supabase Auth e pedidos são montados no navegador e enviados pelo WhatsApp.

## Desenvolvimento

Requisitos: Node.js 20+ e npm.

```bash
npm install
Copy-Item .env.example .env.local
npm run dev
```

Preencha `.env.local` com os valores dos ambientes correspondentes:

```env
VITE_API_BASE_URL=https://api.seudominio.com
VITE_PUBLIC_APP_URL=http://localhost:5173
VITE_SUPABASE_URL=https://seu-projeto.supabase.co
VITE_SUPABASE_ANON_KEY=sua-chave-anon-publica
VITE_DEMO_STORE_SLUG=
```

`VITE_API_BASE_URL` é a origem da API (o cliente acrescenta `/api/v1/catalog`). `VITE_PUBLIC_APP_URL` é a origem usada nos redirects de confirmação e recuperação; use `http://localhost:5173` em desenvolvimento e `https://vitrineii.com.br` em produção, cada uma autorizada no Supabase. A chave anon do Supabase é pública; nunca coloque service role, tokens de acesso ou credenciais de pagamento em variáveis `VITE_`. `VITE_DEMO_STORE_SLUG` é opcional e aponta para uma loja real ativa exibida em `/demonstracao`.

## Autenticação Supabase

O frontend usa um cliente Supabase compartilhado com PKCE, sessão persistente e renovação automática. O SDK processa o código PKCE dos redirects; `/auth/callback` é usado na confirmação de cadastro e `/redefinir-senha` na recuperação. O dashboard identifica a conta com `GET /api/v1/catalog/stores/me`; somente a resposta `STORE_NOT_FOUND` leva ao onboarding. A loja e o trial só são criados após o comerciante enviar o formulário de onboarding.

Cadastre no Supabase Auth as URLs exatas por ambiente: `https://vitrineii.com.br/auth/callback`, `https://vitrineii.com.br/redefinir-senha`, `http://localhost:5173/auth/callback` e `http://localhost:5173/redefinir-senha`. Use `https://vitrineii.com.br` como Site URL de produção. O remetente e SMTP Resend, templates de confirmação/redefinição e allowlist CORS da API precisam ser configurados no painel dos respectivos serviços; esta implementação não altera serviços remotos. A origem CORS de produção para a API é `https://vitrineii.com.br`.

O frontend aceita `VITE_SUPABASE_ANON_KEY` já usado pelo projeto; `VITE_SUPABASE_PUBLISHABLE_KEY` também pode ser usado quando provisionado pela equipe. `VITE_API_BASE_URL` ainda precisa receber o host real da API por ambiente: o repositório contém apenas o exemplo `https://api.seudominio.com`, não uma URL de produção confirmada.

## Contrato integrado

O cliente HTTP central (`src/services/api/client.ts`) injeta `Authorization: Bearer <access_token>` somente em rotas privadas. O proprietário é sempre identificado pela API a partir do token; o frontend não envia `owner_id` nem `store_id`. Os erros preservam `request_id` em memória para suporte e exibem mensagens amigáveis.

### Endpoints usados

Privados:

- `GET /stores/me`, `POST /stores`, `PATCH /stores/me`, `GET /stores/check-slug?slug=...`
- `GET /categories`, `POST /categories`, `PATCH /categories/:id`, `DELETE /categories/:id`
- `GET /products`, `POST /products`, `GET /products/:id`, `PATCH /products/:id`, `DELETE /products/:id`
- `POST /products/:id/image-upload` cria credenciais temporárias para upload de produto autorizado
- `GET /metrics`

Públicos:

- `GET /public/stores/:slug`
- `GET /public/stores/:slug/categories`
- `GET /public/stores/:slug/products` (com filtro de categoria opcional)
- `GET /public/stores/:slug/products/:productSlug`
- `POST /public/stores/:slug/events` (`page_view`, `product_view`, `whatsapp_click`)

A lista da demonstração de planos não mostra valores ou limites porque a API não oferece consulta comercial/cobrança. Não há interface de checkout, pedidos ou renovação. As imagens são reduzidas no navegador para WebP, até 800×800 e 150 KB, enviadas ao bucket público `catalog-product-images` por token assinado pela API; somente o caminho fica em `image_path`. O carrinho permanece local e o evento de WhatsApp contém somente o tipo do evento, sem dados do comprador.

## Lacunas do contrato

O cliente central desembrulha respostas `{ ok, data, request_id }` e normaliza os campos do PostgreSQL de snake_case para camelCase. Os contadores de métricas são convertidos para number no frontend. Permanecem as lacunas de endpoint para consultar assinatura isoladamente, checkout e API de pedidos. O botão do carrinho abre um link `wa.me` com o texto do pedido; o cliente confirma o envio no WhatsApp.

Antes de publicar, configure CORS na API para a origem exata que será usada pelo frontend (por exemplo `https://www.seudominio.com`; cada domínio de produção/preview precisa ser avaliado conforme a configuração do servidor). A origem local padrão é `http://localhost:5173`. O catálogo segue desabilitado até validação operacional da API; este frontend não ativa `CATALOG_ENABLED` e não faz deploy.

## Build e testes

```bash
npm run build
npm test
```

O build de produção é minificado pelo Vite/esbuild, gera nomes com hash e desativa source maps. Os testes cobrem o mapeamento de endpoints privados e públicos, eventos agregados, otimização para WebP e a montagem do link de WhatsApp.

