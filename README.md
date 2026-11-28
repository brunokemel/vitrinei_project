# Vitrineii Web

Frontend em React, Vite e TypeScript para a plataforma de catálogos digitais Vitrineii.

## Requisitos

- Node.js 20 ou superior
- npm

## Desenvolvimento

```bash
npm install
npm run dev
```

## Configuração da API

Copie `.env.example` para `.env.local` e informe `VITE_API_BASE_URL`. O cliente HTTP Fetch está em `src/services/api/client.ts`. O endereço depende da API central existente; este projeto não cria servidor nem banco de dados.

O contrato de autenticação, produtos, lojas, pedidos, pagamento e upload ainda não foi fornecido. Por isso a experiência atual usa dados iniciais e persistência local no navegador para permitir navegação e avaliação funcional. O cadastro/login não autentica de verdade e não deve ser tratado como mecanismo de segurança. Substitua os métodos do `AppContext` por chamadas aos endpoints antes de produção. A finalização WhatsApp usa um telefone demonstrativo em `StorefrontPage.tsx`, que deve ser obtido dos dados reais da loja.

Valores e limites comerciais provisórios ficam somente em `src/config/commercial.ts` e devem ser substituídos pela configuração retornada pela API quando disponível.

## Performance

O build de produção do Vite já minifica JavaScript e CSS e aplica nomes com hash aos arquivos compilados. Mantenha assets públicos otimizados: a logo ativa é servida em WebP lossless (`public/Vitrineii_Logo.webp`); versões-fonte ficam fora de `public/` para não serem copiadas ao deploy. Para imagens de catálogo, prefira dimensões responsivas e compressão adequada ao tamanho em que serão exibidas.

## Scripts

- `npm run dev`: servidor local
- `npm run build`: verificação TypeScript e build de produção
- `npm run preview`: prévia do build
- `npm test`: suíte Vitest

## Rotas

As rotas públicas e administrativas descritas no pedido estão configuradas em `src/app/router/AppRouter.tsx`. As áreas sem contrato de API, como pedidos e conta, estão preparadas como páginas conectáveis.
