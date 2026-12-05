import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('../../services/api/catalog', () => ({ catalogApi: { postPublicEvent: vi.fn() } }))
import { catalogApi } from '../../services/api/catalog'
import { trackStorefrontEvent } from './metrics'

const postEvent = vi.mocked(catalogApi.postPublicEvent)

describe('métricas da vitrine', () => {
  beforeEach(() => { sessionStorage.clear(); postEvent.mockReset(); postEvent.mockResolvedValue({ recorded: true }) })

  it('não repete visitas após remontagem/F5 na mesma aba, mas conta outra loja', async () => {
    await trackStorefrontEvent('loja-a', { type: 'page_view' })
    // Recarrega o módulo para representar perda da memória JavaScript no F5.
    vi.resetModules()
    const reloaded = await import('./metrics')
    await reloaded.trackStorefrontEvent('loja-a', { type: 'page_view' })
    await reloaded.trackStorefrontEvent('loja-b', { type: 'page_view' })
    expect(postEvent).toHaveBeenCalledTimes(2)
  })

  it('conta uma nova visita depois de trinta minutos', async () => {
    const now = vi.spyOn(Date, 'now').mockReturnValue(1_800_001)
    try {
      await trackStorefrontEvent('loja-a', { type: 'page_view' })
      now.mockReturnValue(3_600_001)
      await trackStorefrontEvent('loja-a', { type: 'page_view' })
      expect(postEvent).toHaveBeenCalledTimes(2)
    } finally { now.mockRestore() }
  })

  it('deduplica cada produto e preserva ações sucessivas de sacola e WhatsApp', async () => {
    for (const productId of ['produto-a', 'produto-a', 'produto-b']) {
      await trackStorefrontEvent('loja-a', { type: 'product_view', productId })
    }
    for (let count = 0; count < 2; count++) {
      await trackStorefrontEvent('loja-a', { type: 'cart_add', productId: 'produto-a' })
      await trackStorefrontEvent('loja-a', { type: 'whatsapp_click' })
    }
    expect(postEvent).toHaveBeenCalledTimes(6)
  })

  it('falhas de coleta não bloqueiam a loja nem impedem nova tentativa', async () => {
    postEvent.mockRejectedValueOnce(new Error('offline'))
    await expect(trackStorefrontEvent('loja-a', { type: 'page_view' })).resolves.toBeUndefined()
    await trackStorefrontEvent('loja-a', { type: 'page_view' })
    expect(postEvent).toHaveBeenCalledTimes(2)
  })
})
