import { api } from './client'
import type {
  CategoryRecord,
  CreateCategoryPayload,
  CreateProductPayload,
  CreateStorePayload,
  DiscoveryResponse,
  MetricsRecord,
  ProductRecord,
  StoreReviewRecord,
  StoreReviewsResponse,
  StoreRecord,
  UpdateCategoryPayload,
  UpdateProductPayload,
  UpdateStorePayload,
} from '../../types'
import { createLocalDemoCategory, createLocalDemoProduct, createLocalDemoStore, deactivateLocalDemoCategory, deactivateLocalDemoProduct, getLocalDemoProduct, getLocalDemoPublicProduct, getLocalDemoStore, isLocalDemoActive, isLocalDemoSlugAvailable, localDemoCategories, localDemoMetrics, localDemoProducts, updateLocalDemoCategory, updateLocalDemoProduct, updateLocalDemoStore } from '../demo/localDemo'
import { stateName } from '../../features/storefront/regions'

type ListParams = { limit?: number; offset?: number }
type Envelope<T> = { ok: true; data: T; request_id: string }
type ApiRecord = Record<string, unknown>
const listQuery = ({ limit = 50, offset = 0 }: ListParams = {}) => `?limit=${Math.min(100, Math.max(1, limit))}&offset=${Math.max(0, offset)}`
const demoList = <T,>(items: T[], params?: ListParams) => items.slice(params?.offset ?? 0, (params?.offset ?? 0) + (params?.limit ?? 50))

// Em modo demo, até um slug inexistente responde localmente. Isso impede que
// uma URL antiga tente consultar a API comercial ou exija credenciais reais.
const localPublic = <T,>(slug: string, read: () => T): Promise<T> => Promise.resolve().then(() => {
  if (slug !== getLocalDemoStore().slug) throw Object.assign(new Error('CATALOG_NOT_FOUND'), { status: 404, code: 'CATALOG_NOT_FOUND' })
  return read()
})

function camelCaseKeys(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(camelCaseKeys)
  if (!value || typeof value !== 'object') return value
  return Object.fromEntries(Object.entries(value).map(([key, entry]) => [
    key.replace(/_([a-z0-9])/g, (_match, character: string) => character.toUpperCase()),
    camelCaseKeys(entry),
  ]))
}

async function readData<T>(request: Promise<Envelope<T>>): Promise<T> {
  const response = await request
  if (!response || response.ok !== true || !('data' in response)) {
    throw new Error('Resposta inválida da API de catálogo.')
  }
  return response.data
}

async function readRecord<T>(request: Promise<Envelope<ApiRecord>>, key: string): Promise<T> {
  const data = await readData(request)
  const value = data[key]
  if (!value || typeof value !== 'object') throw new Error('Resposta inválida da API de catálogo.')
  return camelCaseKeys(value) as T
}

async function readItems<T>(request: Promise<Envelope<{ items: unknown[] }>>): Promise<T[]> {
  const data = await readData(request)
  if (!Array.isArray(data.items)) throw new Error('Resposta inválida da API de catálogo.')
  return camelCaseKeys(data.items) as T[]
}

export const catalogApi = {
  sendContactMessage: (body: { name: string; email: string; message: string; website: string }) =>
    readData(api<Envelope<{ accepted: boolean }>>('/api/v1/contact', { method: 'POST', body: JSON.stringify(body) })),

  getMyStore: () => isLocalDemoActive() ? Promise.resolve().then(getLocalDemoStore) : readRecord<StoreRecord>(api<Envelope<ApiRecord>>('/stores/me', {}, true), 'store'),
  createStore: (body: CreateStorePayload) => isLocalDemoActive() ? Promise.resolve(createLocalDemoStore(body)) : readRecord<StoreRecord>(api<Envelope<ApiRecord>>('/stores', { method: 'POST', body: JSON.stringify(body) }, true), 'store'),
  updateMyStore: (body: UpdateStorePayload) => isLocalDemoActive() ? Promise.resolve(updateLocalDemoStore(body)) : readRecord<StoreRecord>(api<Envelope<ApiRecord>>('/stores/me', { method: 'PATCH', body: JSON.stringify(body) }, true), 'store'),
  checkSlug: async (slug: string) => isLocalDemoActive() ? { slug, available: isLocalDemoSlugAvailable(slug) } : readData(api<Envelope<{ slug: string; available: boolean }>>(`/stores/check-slug?slug=${encodeURIComponent(slug)}`)),

  getCategories: (params?: ListParams) => isLocalDemoActive() ? Promise.resolve(demoList(localDemoCategories, params)) : readItems<CategoryRecord>(api<Envelope<{ items: unknown[] }>>(`/categories${listQuery(params)}`, {}, true)),
  createCategory: (body: CreateCategoryPayload) => isLocalDemoActive() ? Promise.resolve(createLocalDemoCategory(body)) : readRecord<CategoryRecord>(api<Envelope<ApiRecord>>('/categories', { method: 'POST', body: JSON.stringify(body) }, true), 'category'),
  updateCategory: (id: string, body: UpdateCategoryPayload) => isLocalDemoActive() ? Promise.resolve(updateLocalDemoCategory(id, body)) : readRecord<CategoryRecord>(api<Envelope<ApiRecord>>(`/categories/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify(body) }, true), 'category'),
  deactivateCategory: async (id: string) => { if (isLocalDemoActive()) { deactivateLocalDemoCategory(id); return } await readData(api<Envelope<{ deleted: boolean }>>(`/categories/${encodeURIComponent(id)}`, { method: 'DELETE' }, true)) },

  getProducts: (params?: ListParams & { active?: boolean }) => {
    if (isLocalDemoActive()) return Promise.resolve(demoList(localDemoProducts.filter(product => params?.active === undefined || product.isActive === params.active), params))
    const query = new URLSearchParams(listQuery(params).slice(1))
    if (params?.active !== undefined) query.set('active', String(params.active))
    return readItems<ProductRecord>(api<Envelope<{ items: unknown[] }>>(`/products?${query}`, {}, true))
  },
  getProduct: (id: string) => isLocalDemoActive() ? Promise.resolve(getLocalDemoProduct(id)) : readRecord<ProductRecord>(api<Envelope<ApiRecord>>(`/products/${encodeURIComponent(id)}`, {}, true), 'product'),
  createProductImageUpload: (id: string) => readData(api<Envelope<{ path: string; token: string }>>(`/products/${encodeURIComponent(id)}/image-upload`, { method: 'POST' }, true)),
  uploadProductImage: (id: string, file: File) => readData(api<Envelope<{ path: string }>>(`/products/${encodeURIComponent(id)}/image`, { method: 'POST', headers: { 'Content-Type': 'image/webp' }, body: file }, true)),
  createProduct: (body: CreateProductPayload) => isLocalDemoActive() ? Promise.resolve(createLocalDemoProduct(body)) : readRecord<ProductRecord>(api<Envelope<ApiRecord>>('/products', { method: 'POST', body: JSON.stringify(body) }, true), 'product'),
  updateProduct: (id: string, body: UpdateProductPayload) => isLocalDemoActive() ? Promise.resolve(updateLocalDemoProduct(id, body)) : readRecord<ProductRecord>(api<Envelope<ApiRecord>>(`/products/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify(body) }, true), 'product'),
  deactivateProduct: async (id: string) => { if (isLocalDemoActive()) { deactivateLocalDemoProduct(id); return } await readData(api<Envelope<{ deleted: boolean }>>(`/products/${encodeURIComponent(id)}`, { method: 'DELETE' }, true)) },

  getMetrics: async () => {
    if (isLocalDemoActive()) return localDemoMetrics.map(metric => ({ ...metric }))
    const rows = await readItems<Record<string, unknown>>(api<Envelope<{ items: unknown[] }>>('/metrics', {}, true))
    return rows.map((row) => ({
      metricDate: String(row.metricDate),
      pageViews: Number(row.pageViews),
      productViews: Number(row.productViews),
      cartAdds: Number(row.cartAdds ?? 0),
      whatsappClicks: Number(row.whatsappClicks),
    })) as MetricsRecord[]
  },

  createStoreCoverImageUpload: () => readData(api<Envelope<{ path: string; token: string }>>('/stores/me/cover-image-upload', { method: 'POST' }, true)),
  uploadStoreCoverImage: (file: File) => readData(api<Envelope<{ path: string }>>('/stores/me/cover-image', { method: 'POST', headers: { 'Content-Type': 'image/webp' }, body: file }, true)),

  getDiscovery: async (query?: string, delivery: 'all' | 'yes' | 'no' = 'all') => {
    const normalized = query?.trim() || ''
    if (isLocalDemoActive()) {
      let store: StoreRecord | null = null
      try { store = getLocalDemoStore() } catch { /* local demo store has not been created yet */ }
      const search = normalized.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('pt-BR')
      const matches = (value: string) => !search || value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('pt-BR').includes(search)
      const matchesDelivery = (offersDelivery: boolean | null | undefined) => delivery === 'all' || offersDelivery === (delivery === 'yes')
      const storeSearch = store ? `${store.name} ${store.description ?? ''} ${store.city ?? ''} ${stateName(store.stateCode)}` : ''
      const stores = store && matchesDelivery(store.offersDelivery) && matches(storeSearch) ? [{ ...store, ratingAverage: 0, ratingCount: 0, recommendationScore: 4 }] : []
      const products = store && normalized && matchesDelivery(store.offersDelivery) && matches(storeSearch) ? localDemoProducts.filter(item => item.isActive && matches(`${item.name} ${item.description ?? ''} ${item.category?.name ?? ''} ${store!.name}`)).map(item => ({
        id: item.id, name: item.name, slug: item.slug, description: item.description ?? null, priceCents: item.priceCents,
        promotionalPriceCents: item.promotionalPriceCents ?? null, imagePath: item.imagePath, categoryName: item.category?.name ?? null,
        categorySlug: item.category?.slug ?? null, storeName: store!.name, storeSlug: store!.slug, city: store!.city ?? null,
        stateCode: store!.stateCode ?? null, offersDelivery: store!.offersDelivery ?? null, ratingAverage: 0, ratingCount: 0,
      })) : []
      const categories = store && normalized && matchesDelivery(store.offersDelivery) && matches(storeSearch) ? localDemoCategories.filter(item => item.isActive && matches(`${item.name} ${store!.name} ${store!.city ?? ''} ${stateName(store!.stateCode)}`)).map(item => ({ id: item.id, name: item.name, slug: item.slug, storeName: store!.name, storeSlug: store!.slug, city: store!.city ?? null, stateCode: store!.stateCode ?? null, offersDelivery: store!.offersDelivery ?? null })) : []
      return { query: normalized || null, delivery, stores, products, categories } satisfies DiscoveryResponse
    }
    const params = new URLSearchParams()
    if (normalized) params.set('q', normalized)
    if (delivery !== 'all') params.set('delivery', delivery)
    const search = params.toString()
    return camelCaseKeys(await readData(api<Envelope<unknown>>(`/public/discovery${search ? `?${search}` : ''}`))) as DiscoveryResponse
  },
  getPublicStoreReviews: async (slug: string, params?: ListParams) => {
    if (isLocalDemoActive()) return localPublic(slug, () => ({ summary: { averageRating: 0, reviewCount: 0 }, items: [], limit: params?.limit ?? 10, offset: params?.offset ?? 0 }))
    const data = await readData(api<Envelope<unknown>>(`/public/stores/${encodeURIComponent(slug)}/reviews${listQuery({ limit: 10, ...params })}`))
    return camelCaseKeys(data) as StoreReviewsResponse
  },
  getMyStoreReview: async (slug: string) => {
    // O usuário da demo é o dono da loja e ainda não possui avaliação própria.
    if (isLocalDemoActive()) return localPublic(slug, () => null)
    const data = await readData(api<Envelope<{ review: ApiRecord | null }>>(`/stores/${encodeURIComponent(slug)}/reviews/me`, {}, true))
    return data.review ? camelCaseKeys(data.review) as StoreReviewRecord : null
  },
  saveStoreReview: (slug: string, body: { rating: number; comment: string }) =>
    isLocalDemoActive() ? localPublic(slug, () => { throw Object.assign(new Error('O responsável não pode avaliar a própria loja.'), { status: 403, code: 'STORE_OWNER_CANNOT_REVIEW' }) }) :
      readRecord<StoreReviewRecord>(api<Envelope<ApiRecord>>(`/stores/${encodeURIComponent(slug)}/reviews`, { method: 'POST', body: JSON.stringify(body) }, true), 'review'),

  getPublicStore: (slug: string) => isLocalDemoActive() ? localPublic(slug, getLocalDemoStore) : readRecord<StoreRecord>(api<Envelope<ApiRecord>>(`/public/stores/${encodeURIComponent(slug)}`), 'store'),
  getPublicCategories: (slug: string, params?: ListParams) => isLocalDemoActive() ? localPublic(slug, () => demoList(localDemoCategories.filter(category => category.isActive), params)) : readItems<CategoryRecord>(api<Envelope<{ items: unknown[] }>>(`/public/stores/${encodeURIComponent(slug)}/categories${listQuery(params)}`)),
  getPublicProducts: (slug: string, params?: ListParams & { category?: string }) => {
    if (isLocalDemoActive()) return localPublic(slug, () => demoList(localDemoProducts.filter(product => product.isActive && (!params?.category || product.category?.slug === params.category)), params))
    const query = new URLSearchParams(listQuery(params).slice(1))
    if (params?.category) query.set('category', params.category)
    return readItems<ProductRecord>(api<Envelope<{ items: unknown[] }>>(`/public/stores/${encodeURIComponent(slug)}/products?${query}`))
  },
  getPublicProduct: (slug: string, productSlug: string) => isLocalDemoActive() ? localPublic(slug, () => getLocalDemoPublicProduct(productSlug)) : readRecord<ProductRecord>(api<Envelope<ApiRecord>>(`/public/stores/${encodeURIComponent(slug)}/products/${encodeURIComponent(productSlug)}`), 'product'),
  postPublicEvent: (slug: string, body: { type: 'page_view' | 'whatsapp_click' } | { type: 'product_view' | 'cart_add'; productId: string }) =>
    isLocalDemoActive() ? localPublic(slug, () => ({ recorded: false })) : readData(api<Envelope<{ recorded: boolean }>>(`/public/stores/${encodeURIComponent(slug)}/events`, { method: 'POST', body: JSON.stringify(body) })),
}
