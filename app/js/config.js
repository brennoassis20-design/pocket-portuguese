/* Pocket Portuguese - configuracao. Troque os placeholders pelas URLs reais do checkout. */
window.PP_CONFIG = {
  VERSION: '1.0.0',
  // true = mostra o botao "Test: simulate purchase" na tela de oferta. Mude para false antes de vender.
  TEST_MODE: false,
  PRICES: { 'rio-slang': 5.90, 'love-family': 6.90, 'carnaval': 5.90, 'complete': 29.90 },
  CHECKOUT_URLS: {
    'rio-slang': 'https://pay.cakto.com.br/qewi5dv',
    'love-family': 'https://pay.cakto.com.br/mw42jhw',
    'carnaval': 'https://pay.cakto.com.br/ar7noug',
    'complete': 'https://pay.cakto.com.br/3cmj7rw'
  },
  // Referencia (produto de frente, nao usado no app): https://pay.cakto.com.br/d7tpcq7
  // (Producao: backend em membros.bagencymidia.site, chamado por CORS a partir de pocket.kitmundi.com/app/.)
  // API_BASE vazio = MODO DE TESTE (localStorage + ?unlock=, sem login). Preenchido (ex.: 'https://painel.../') = modo real:
  // login por link no e-mail + GET /api/pp/entitlements. Com API_BASE preenchido, TEST_MODE e ignorado.
  API_BASE: 'https://membros.bagencymidia.site',
  // Pagina de vendas (raiz do site; o app fica em /app/). Usada na tela "No active purchase".
  SALES_URL: 'https://pocket.kitmundi.com/',
  SUPPORT_EMAIL: 'support@kitmundi.com',
  // Opcional, so para renovar a sessao sem pedir e-mail de novo (Supabase /auth/v1/token?grant_type=refresh_token).
  // Vazio = ao expirar, pede o e-mail de novo.
  SUPABASE_URL: '',
  SUPABASE_ANON_KEY: '',
  DESTINATIONS: ['Rio de Janeiro', 'Salvador', 'São Paulo', 'Florianópolis', 'Foz do Iguaçu', 'Other']
};
