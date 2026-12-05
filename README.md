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

### Acesso da Área do cliente

`/cliente/entrar` usa `signInWithOtp` com `shouldCreateUser: true`. O cliente informa somente o e-mail, recebe um código e confirma a posse da caixa postal na mesma tela; não cadastra senha. A sessão permanece salva no navegador. Em um novo acesso sem sessão, solicita outro código. Digitar o e-mail sozinho não autoriza acesso aos dados da conta.

No Supabase do projeto, confira o provedor Email e a permissão de novos cadastros. Configure SMTP com remetente/domínio verificado no provedor e o template **Magic Link** com `{{ .Token }}`. Para o primeiro acesso, confira também **Confirm signup**. Autorize os callbacks exatos `https://vitrineii.com.br/auth/callback?flow=customer` e `http://localhost:5173/auth/callback?flow=customer`, além dos callbacks de lojista já documentados. O fluxo PKCE requer abrir o link no mesmo navegador que solicitou o acesso.

Um HTTP 500 em `/auth/v1/otp` não confirma e-mail inválido. Consulte o JSON da resposta e os logs de Auth no Supabase: falhas de SMTP/templates e erros em triggers de `auth.users` exigem correções diferentes. O banco deste projeto é compartilhado com outros aplicativos; não remova triggers ou desative confirmação de e-mail para contornar o erro. A configuração remota não é alterada pelo frontend.

A página `/cliente/conta` confirma a sessão e permite sair. Histórico de lojas vistas e sincronização desse histórico entre dispositivos ainda não estão implementados. Pedidos pelo WhatsApp não são registrados como compras nesta conta.

A Área do cliente aceita códigos numéricos de 6 a 10 dígitos e chama `verifyOtp` com `type: email`. Só conclui o acesso com uma sessão Supabase válida. O código fica apenas em memória. O reenvio aguarda 60 segundos; os limites do provedor continuam valendo. Para enviar código, mantenha `{{ .Token }}` nos templates Magic Link e Confirm signup. Links existentes continuam sendo processados pelo callback.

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
- `POST /public/stores/:slug/events` (`page_view`, `product_view`, `cart_add`, `whatsapp_click`)

As recomendações de lojas combinam avaliações e atividade recente: visitas, produtos vistos, adições à sacola e cliques no WhatsApp. O painel mostra esses quatro agregados. Produtos vistos e adições à sacola enviam `productId`, validado pela API como produto ativo da loja. Clique no WhatsApp não comprova mensagem enviada ou venda.

Visitas à loja e ao produto são agrupadas por 30 minutos por loja/produto na mesma aba, usando `sessionStorage` para não contar F5 como nova visita. São contagens de visitas, não visitantes únicos; outra aba/dispositivo e armazenamento bloqueado podem gerar nova contagem. O cliente não impede falsificação de eventos. Recarregar não gera eventos de sacola ou WhatsApp.

Para publicar a métrica de sacola, aplicar antes a migration `202612050001_catalog_cart_metrics.sql` da API e publicar o backend; depois, publicar este frontend. Migration e deploy não são executados automaticamente.

A lista da demonstração de planos não mostra valores ou limites porque a API não oferece consulta comercial/cobrança. Não há interface de checkout, pedidos ou renovação. O cadastro de produtos aceita JPG, PNG e WebP até 12 MB, reduz a imagem no navegador para WebP de até 800×800 e 150 KB, solicita um token temporário à API e envia o arquivo ao bucket público `catalog-product-images`; somente o caminho fica em `image_path`. A API precisa implementar `POST /products/:id/image-upload`, e o projeto Supabase precisa ter o bucket público correspondente. O carrinho permanece local. Ao confirmar, o frontend abre `wa.me` com a mensagem do pedido e registra somente o evento `whatsapp_click`; não há pedido gravado na API.

### Teste ponta a ponta

Para testar no ambiente real, configure `VITE_API_BASE_URL` com a origem da API de produção, as variáveis públicas do Supabase e, se necessário, `VITE_CATALOG_STORAGE_BUCKET` (padrão `catalog-product-images`). Autorize a origem exata do site no CORS da API. No Render, o domínio observado em produção é `https://www.vitrineii.com.br`; `https://vitrineii.com.br` é outra origem e só precisa ser autorizada se também servir o frontend. A API deve responder ao preflight `OPTIONS` das rotas `/api/v1/catalog/*` e liberar os headers `Authorization` e `Content-Type`. Para emitir o token assinado, configure no backend `SUPABASE_URL` e `SUPABASE_SECRET_KEY`; a chave privada nunca deve ir para o frontend.

Depois de confirmar o e-mail e entrar, crie uma loja com um número de WhatsApp de teste no formato internacional, por exemplo `5511999999999`. No painel, cadastre uma categoria e um produto, selecione uma imagem e publique. Abra `/loja/<slug>` em uma janela anônima, adicione o produto à sacola e clique para enviar pelo WhatsApp. Confira a mensagem e os valores antes de enviar do WhatsApp. Esse caminho abre o WhatsApp do navegador/dispositivo; a API não registra nem envia o pedido. Não use dados ou telefones de clientes reais durante os testes.

Para experimentar sem API, use `npm run demo` e acesse `http://127.0.0.1:5173/painel`. A loja Ateliê da Ana já vem pronta, com categorias e produtos mockados; a vitrine pública está em `/loja/atelie-da-ana-demo`. Se precisar entrar novamente, use `devkemel` e senha `12345`. Alterações e imagens ficam na memória do navegador; links internos preservam essa sessão, enquanto recarregar a página restaura os dados iniciais. O envio real pelo WhatsApp não faz parte do teste local.

O comando agora abre `/painel`, onde o card **Testar pagamento** oferece o plano
de R$ 13,99/mês no laboratório Mercado Pago. Para gerar o checkout de teste,
configure `MP_DEMO_ACCESS_TOKEN` na API `C:/Codes/BOLAO_COPA/api` e execute lá
`npm run mp:demo`. O card aparece sem essa configuração; ela é necessária para
criar preferências. Consulte [o roteiro da demo](PAGAMENTOS_DEMO.md).

## Lacunas do contrato

O cliente central desembrulha respostas `{ ok, data, request_id }` e normaliza os campos do PostgreSQL de snake_case para camelCase. Os contadores de métricas são convertidos para number no frontend. Permanecem as lacunas de endpoint para consultar assinatura isoladamente, checkout e API de pedidos. O botão do carrinho abre um link `wa.me` com o texto do pedido; o cliente confirma o envio no WhatsApp.

Antes de publicar, configure CORS na API para cada origem exata usada pelo frontend; cada domínio de preview também precisa de autorização explícita. A origem local padrão é `http://localhost:5173`. O frontend não ativa `CATALOG_ENABLED` e não faz deploy.

## Build e testes

```bash
npm run build
npm test
```

O build de produção é minificado pelo Vite/esbuild, gera nomes com hash e desativa source maps. Os testes cobrem o mapeamento de endpoints privados e públicos, eventos agregados, otimização para WebP e a montagem do link de WhatsApp.
