# Pagamentos Mercado Pago na demonstração local

1. Na API `C:/Codes/BOLAO_COPA/api`, configure `MP_DEMO_ACCESS_TOKEN` no `.env`
   com a credencial da **conta vendedora de teste** do Mercado Pago.
2. Na API, execute `npm run mp:demo`.
3. Neste frontend, execute `npm run demo`.
4. Na visão geral `/painel`, clique no card **Testar pagamento**.
5. Conecte ao laboratório e clique **Gerar checkout de teste**.
6. Abra o link com uma conta compradora de teste, de preferência em janela anônima.
7. Copie o ID do pagamento no Mercado Pago e use **Consultar pagamento** na demo.

O card aparece mesmo antes de criar a loja fictícia. O acesso direto continua
em `http://127.0.0.1:5173/painel/pagamentos-demo`. O preço é R$ 13,99/mês,
com renovação manual. O laboratório não altera sua loja, não concede acesso
comercial e não precisa de banco, migration, Supabase ou JWT.

Sem configurar a chave, o card e a tela aparecem; ao conectar, a tela informa
como configurá-la. Nenhuma preferência é criada ao abrir a página.

## Segurança e limites

- Chave somente no backend; nunca usar `VITE_MP_ACCESS_TOKEN`.
- O servidor fica em `127.0.0.1:6544`, aceita apenas origens locais da porta 5173
  e exige token temporário de sessão. Não é importado pela API comercial.
- O backend consulta a conta e exige `tags` com `test_user` antes de criar checkout.
  Credencial `APP_USR` pode pertencer à conta de teste; prefixo sozinho não basta.
- Use vendedor, comprador e cartões de teste. O link é validado pelo backend
  antes de chegar à tela. A aprovação é consultada no Mercado Pago e precisa
  corresponder à referência local, recebedor, BRL, R$ 13,99 e `live_mode=false`.
- Não existe botão que force aprovação nem webhook público neste laboratório.
  Webhooks comerciais têm testes próprios na API; localhost não recebe eventos
  remotos sem uma URL pública configurada separadamente.
- Tentativas ficam na memória até reiniciar o backend. Em timeout inconclusivo,
  conferir a preferência na conta de teste antes de iniciar outra tentativa.
- Build de produção elimina card, rota e módulo do laboratório.

Referência: [contas de teste oficiais](https://www.mercadopago.com.br/developers/pt/docs/checkout-pro-preferences/test-accounts).

Validação: `npm test` e `npm run build`.
