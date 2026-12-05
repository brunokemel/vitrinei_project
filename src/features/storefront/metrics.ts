import { catalogApi } from '../../services/api/catalog'

type PublicEvent = Parameters<typeof catalogApi.postPublicEvent>[1]
const VISIT_WINDOW_MS = 30 * 60 * 1000
const inFlight = new Set<string>()

// sessionStorage sobrevive ao F5, sem enviar identidade do visitante à API.
// A janela vale por loja/produto nesta aba; não representa visitantes únicos.
export async function trackStorefrontEvent(slug: string, event: PublicEvent): Promise<void> {
  const deduplicate = event.type === 'page_view' || event.type === 'product_view'
  const productId = 'productId' in event ? event.productId : ''
  const key = `vitrineii:metric:${slug}:${event.type}:${productId}`
  if (inFlight.has(key)) return
  const now = Date.now()
  if (deduplicate) {
    try {
      const previous = Number(sessionStorage.getItem(key))
      if (previous > 0 && now >= previous && now - previous < VISIT_WINDOW_MS) return
    } catch { /* Com armazenamento bloqueado, a coleta continua sem deduplicação após F5. */ }
  }
  inFlight.add(key)
  try {
    await catalogApi.postPublicEvent(slug, event)
    // Só marca envio concluído; uma falha permite tentar novamente no próximo acesso.
    if (deduplicate) {
      try { sessionStorage.setItem(key, String(now)) } catch { /* Métrica não bloqueia a vitrine. */ }
    }
  } catch { /* Falhas de telemetria nunca interrompem sacola ou contato com a loja. */ }
  finally { inFlight.delete(key) }
}
