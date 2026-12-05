import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('./client', () => ({ api: vi.fn() }))
import { api } from './client'
import { catalogApi } from './catalog'

const mockedApi = vi.mocked(api)
const envelope = (data: unknown) => ({ ok: true as const, data, request_id: 'req_test' })

describe('catalogApi contract mapping', () => {
  beforeEach(() => mockedApi.mockReset())

  it('unwraps the store envelope and converts database field names', async () => {
    mockedApi.mockResolvedValue(envelope({ store: { id: 'store-1', owner_id: 'user-1', whatsapp_number: '5511999999999', primary_color: '#2563eb', subscription_status: 'trialing', trial_ends_at: '2026-12-01T00:00:00Z' } }))
    const store = await catalogApi.getMyStore()
    expect(store).toMatchObject({ id: 'store-1', ownerId: 'user-1', whatsappNumber: '5511999999999', primaryColor: '#2563eb', subscriptionStatus: 'trialing', trialEndsAt: '2026-12-01T00:00:00Z' })
    expect(mockedApi).toHaveBeenCalledWith('/stores/me', {}, true)
  })

  it('maps paginated product rows from the actual API response', async () => {
    mockedApi.mockResolvedValue(envelope({ items: [{ id: 'product-1', category_id: 'category-1', price_cents: 4990, promotional_price_cents: 4290, image_path: 'products/mug.webp', availability_status: 'available', is_featured: true, is_active: true, display_order: 2 }], limit: 25, offset: 50 }))
    const products = await catalogApi.getProducts({ limit: 25, offset: 50, active: true })
    expect(products[0]).toMatchObject({ id: 'product-1', categoryId: 'category-1', priceCents: 4990, promotionalPriceCents: 4290, imagePath: 'products/mug.webp', availabilityStatus: 'available', isFeatured: true, isActive: true, displayOrder: 2 })
    expect(mockedApi).toHaveBeenCalledWith('/products?limit=25&offset=50&active=true', {}, true)
  })

  it('unwraps nested category response and converts row fields', async () => {
    mockedApi.mockResolvedValue(envelope({ category: { id: 'category-1', name: 'Bolsas', display_order: 3, is_active: true } }))
    expect(await catalogApi.createCategory({ name: 'Bolsas', slug: 'bolsas', displayOrder: 3 })).toMatchObject({ displayOrder: 3, isActive: true })
  })

  it('queries public products without authentication and maps response envelopes', async () => {
    mockedApi.mockResolvedValue(envelope({ items: [{ id: 'product-1', price_cents: 3000, category_id: null, image_path: null, availability_status: 'available', is_featured: false }], limit: 10, offset: 0 }))
    const products = await catalogApi.getPublicProducts('loja-ana', { category: 'bolsas', limit: 10 })
    expect(products[0]).toMatchObject({ id: 'product-1', priceCents: 3000 })
    expect(mockedApi).toHaveBeenCalledWith('/public/stores/loja-ana/products?limit=10&offset=0&category=bolsas')
  })

  it('sends only documented aggregate event fields', async () => {
    mockedApi.mockResolvedValue(envelope({ recorded: true }))
    await catalogApi.postPublicEvent('loja-ana', { type: 'whatsapp_click' })
    expect(mockedApi).toHaveBeenCalledWith('/public/stores/loja-ana/events', {
      method: 'POST', body: JSON.stringify({ type: 'whatsapp_click' }),
    })
  })

  it('reports cart interaction with its product and maps daily aggregates', async () => {
    mockedApi.mockResolvedValue(envelope({ recorded: true }))
    await catalogApi.postPublicEvent('loja-ana', { type: 'cart_add', productId: 'product-1' })
    expect(mockedApi).toHaveBeenLastCalledWith('/public/stores/loja-ana/events', {
      method: 'POST', body: JSON.stringify({ type: 'cart_add', productId: 'product-1' }),
    })
    mockedApi.mockResolvedValue(envelope({ items: [{ metric_date: '2026-12-05', page_views: '9', product_views: '6', cart_adds: '3', whatsapp_clicks: '1' }] }))
    expect(await catalogApi.getMetrics()).toEqual([{ metricDate: '2026-12-05', pageViews: 9, productViews: 6, cartAdds: 3, whatsappClicks: 1 }])
    mockedApi.mockResolvedValue(envelope({ items: [{ metric_date: '2026-12-05', page_views: 0, product_views: 0, whatsapp_clicks: 0 }] }))
    expect((await catalogApi.getMetrics())[0].cartAdds).toBe(0)
  })
})
