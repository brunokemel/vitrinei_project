import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('./client', () => ({ api: vi.fn() }))
import { api } from './client'
import { catalogApi } from './catalog'

const mockedApi = vi.mocked(api)

describe('catalogApi endpoint wiring', () => {
  beforeEach(() => mockedApi.mockReset())

  it('uses the authenticated merchant store endpoint', async () => {
    mockedApi.mockResolvedValue({ id: 'store-1' })
    await catalogApi.getMyStore()
    expect(mockedApi).toHaveBeenCalledWith('/stores/me', {}, true)
  })

  it('passes product pagination and active filter to the private catalog', async () => {
    mockedApi.mockResolvedValue([])
    await catalogApi.getProducts({ limit: 25, offset: 50, active: true })
    expect(mockedApi).toHaveBeenCalledWith('/products?limit=25&offset=50&active=true', {}, true)
  })

  it('queries a public category without requiring authentication', async () => {
    mockedApi.mockResolvedValue([])
    await catalogApi.getPublicProducts('loja-ana', { category: 'bolsas', limit: 10 })
    expect(mockedApi).toHaveBeenCalledWith('/public/stores/loja-ana/products?limit=10&offset=0&category=bolsas')
  })

  it('sends only the documented aggregate event fields', async () => {
    mockedApi.mockResolvedValue(undefined)
    await catalogApi.postPublicEvent('loja-ana', { type: 'whatsapp_click' })
    expect(mockedApi).toHaveBeenCalledWith('/public/stores/loja-ana/events', {
      method: 'POST', body: JSON.stringify({ type: 'whatsapp_click' }),
    })
  })
})
