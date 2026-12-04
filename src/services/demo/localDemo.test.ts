import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const { remoteApi } = vi.hoisted(() => ({ remoteApi: vi.fn() }))
vi.mock('../api/client', () => ({ api: remoteApi }))

// Falhar caso qualquer operação da vitrine demo tente atravessar a fronteira HTTP.
describe('vitrine local sem API', () => {
  beforeEach(() => {
    vi.resetModules()
    vi.stubEnv('DEV', true)
    vi.stubEnv('MODE', 'demo')
    remoteApi.mockReset().mockRejectedValue(new Error('A demo não pode consultar a API'))
  })
  afterEach(() => { vi.unstubAllEnvs(); vi.resetModules() })

  it('starts with a store and serves products, categories, reviews and events offline', async () => {
    const { catalogApi } = await import('../api/catalog')
    const store = await catalogApi.getMyStore()
    expect(store.slug).toBe('atelie-da-ana-demo')
    expect(await catalogApi.getPublicStore(store.slug)).toMatchObject({ name: 'Ateliê da Ana' })
    expect(await catalogApi.getPublicCategories(store.slug)).toHaveLength(2)
    const products = await catalogApi.getPublicProducts(store.slug)
    expect(products).toHaveLength(3)
    expect(await catalogApi.getPublicProduct(store.slug, products[0].slug)).toMatchObject({ id: products[0].id })
    expect(await catalogApi.getPublicStoreReviews(store.slug)).toMatchObject({ items: [] })
    expect(await catalogApi.getMyStoreReview(store.slug)).toBeNull()
    expect(await catalogApi.postPublicEvent(store.slug, { type: 'page_view' })).toEqual({ recorded: false })
    await expect(catalogApi.saveStoreReview(store.slug, { rating: 5, comment: '' })).rejects.toMatchObject({ code: 'STORE_OWNER_CANNOT_REVIEW' })
    expect(remoteApi).not.toHaveBeenCalled()
  })

  it('keeps store edits and the matching public slug inside the local session', async () => {
    const { catalogApi } = await import('../api/catalog')
    await catalogApi.updateMyStore({ name: 'Minha loja editada', slug: 'minha-loja-editada' })
    expect(await catalogApi.getMyStore()).toMatchObject({ name: 'Minha loja editada', slug: 'minha-loja-editada' })
    expect(await catalogApi.getPublicStore('minha-loja-editada')).toMatchObject({ name: 'Minha loja editada' })
    await expect(catalogApi.getPublicStore('atelie-da-ana-demo')).rejects.toMatchObject({ code: 'CATALOG_NOT_FOUND', status: 404 })
    expect(remoteApi).not.toHaveBeenCalled()
  })

  it('unknown demo slugs reject locally instead of falling through to the commercial API', async () => {
    const { catalogApi } = await import('../api/catalog')
    const lookups = [() => catalogApi.getPublicStore('inexistente'), () => catalogApi.getPublicCategories('inexistente'),
      () => catalogApi.getPublicProducts('inexistente'), () => catalogApi.getPublicProduct('inexistente', 'produto'),
      () => catalogApi.getPublicStoreReviews('inexistente'), () => catalogApi.getMyStoreReview('inexistente'),
      () => catalogApi.postPublicEvent('inexistente', { type: 'page_view' })]
    for (const lookup of lookups) await expect(lookup()).rejects.toMatchObject({ code: 'CATALOG_NOT_FOUND' })
    expect(remoteApi).not.toHaveBeenCalled()
  })

  it('reloads the initial mock without onboarding and keeps normal mode using the real API', async () => {
    let { catalogApi } = await import('../api/catalog')
    await catalogApi.updateMyStore({ name: 'Edição temporária' })
    vi.resetModules()
    catalogApi = (await import('../api/catalog')).catalogApi
    expect(await catalogApi.getMyStore()).toMatchObject({ name: 'Ateliê da Ana' })
    expect(remoteApi).not.toHaveBeenCalled()
    vi.stubEnv('MODE', 'development')
    vi.resetModules()
    remoteApi.mockResolvedValue({ ok: true, data: { store: { id: 'server-store', slug: 'loja-real' } }, request_id: 'test' })
    catalogApi = (await import('../api/catalog')).catalogApi
    expect(await catalogApi.getMyStore()).toMatchObject({ id: 'server-store' })
    expect(remoteApi).toHaveBeenCalledWith('/stores/me', {}, true)
  })
})
