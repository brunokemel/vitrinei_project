import { api } from './client'
import type {
  CategoryRecord,
  CreateCategoryPayload,
  CreateProductPayload,
  CreateStorePayload,
  MetricsRecord,
  ProductRecord,
  StoreRecord,
  UpdateCategoryPayload,
  UpdateProductPayload,
  UpdateStorePayload,
} from '../../types'
import { createLocalDemoCategory, createLocalDemoProduct, createLocalDemoStore, deactivateLocalDemoCategory, deactivateLocalDemoProduct, getLocalDemoProduct, getLocalDemoPublicProduct, getLocalDemoStore, isLocalDemoActive, isLocalDemoSlugAvailable, localDemoCategories, localDemoMetrics, localDemoProducts, localDemoStore, updateLocalDemoCategory, updateLocalDemoProduct, updateLocalDemoStore } from '../demo/localDemo'

type ListParams = { limit?: number; offset?: number }
type Envelope<T> = { ok: true; data: T; request_id: string }
type ApiRecord = Record<string, unknown>
const listQuery = ({ limit = 50, offset = 0 }: ListParams = {}) => `?limit=${Math.min(100, Math.max(1, limit))}&offset=${Math.max(0, offset)}`
const demoList = <T,>(items: T[], params?: ListParams) => items.slice(params?.offset ?? 0, (params?.offset ?? 0) + (params?.limit ?? 50))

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
      whatsappClicks: Number(row.whatsappClicks),
    })) as MetricsRecord[]
  },

  getPublicStore: (slug: string) => isLocalDemoActive() && slug === localDemoStore.slug ? Promise.resolve(getLocalDemoStore()) : readRecord<StoreRecord>(api<Envelope<ApiRecord>>(`/public/stores/${encodeURIComponent(slug)}`), 'store'),
  getPublicCategories: (slug: string, params?: ListParams) => isLocalDemoActive() && slug === localDemoStore.slug ? Promise.resolve(demoList(localDemoCategories.filter(category => category.isActive), params)) : readItems<CategoryRecord>(api<Envelope<{ items: unknown[] }>>(`/public/stores/${encodeURIComponent(slug)}/categories${listQuery(params)}`)),
  getPublicProducts: (slug: string, params?: ListParams & { category?: string }) => {
    if (isLocalDemoActive() && slug === localDemoStore.slug) return Promise.resolve(demoList(localDemoProducts.filter(product => product.isActive && (!params?.category || product.category?.slug === params.category)), params))
    const query = new URLSearchParams(listQuery(params).slice(1))
    if (params?.category) query.set('category', params.category)
    return readItems<ProductRecord>(api<Envelope<{ items: unknown[] }>>(`/public/stores/${encodeURIComponent(slug)}/products?${query}`))
  },
  getPublicProduct: (slug: string, productSlug: string) => isLocalDemoActive() && slug === localDemoStore.slug ? Promise.resolve(getLocalDemoPublicProduct(productSlug)) : readRecord<ProductRecord>(api<Envelope<ApiRecord>>(`/public/stores/${encodeURIComponent(slug)}/products/${encodeURIComponent(productSlug)}`), 'product'),
  postPublicEvent: (slug: string, body: { type: 'page_view' | 'product_view'; productId?: string } | { type: 'whatsapp_click' }) =>
    isLocalDemoActive() && slug === localDemoStore.slug ? Promise.resolve({ recorded: false }) : readData(api<Envelope<{ recorded: boolean }>>(`/public/stores/${encodeURIComponent(slug)}/events`, { method: 'POST', body: JSON.stringify(body) })),
}
