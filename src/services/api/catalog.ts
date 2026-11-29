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

type ListParams = { limit?: number; offset?: number }
type Envelope<T> = { ok: true; data: T; request_id: string }
type ApiRecord = Record<string, unknown>
const listQuery = ({ limit = 50, offset = 0 }: ListParams = {}) => `?limit=${Math.min(100, Math.max(1, limit))}&offset=${Math.max(0, offset)}`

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
  getMyStore: () => readRecord<StoreRecord>(api<Envelope<ApiRecord>>('/stores/me', {}, true), 'store'),
  createStore: (body: CreateStorePayload) => readRecord<StoreRecord>(api<Envelope<ApiRecord>>('/stores', { method: 'POST', body: JSON.stringify(body) }, true), 'store'),
  updateMyStore: (body: UpdateStorePayload) => readRecord<StoreRecord>(api<Envelope<ApiRecord>>('/stores/me', { method: 'PATCH', body: JSON.stringify(body) }, true), 'store'),
  checkSlug: async (slug: string) => readData(api<Envelope<{ slug: string; available: boolean }>>(`/stores/check-slug?slug=${encodeURIComponent(slug)}`)),

  getCategories: (params?: ListParams) => readItems<CategoryRecord>(api<Envelope<{ items: unknown[] }>>(`/categories${listQuery(params)}`, {}, true)),
  createCategory: (body: CreateCategoryPayload) => readRecord<CategoryRecord>(api<Envelope<ApiRecord>>('/categories', { method: 'POST', body: JSON.stringify(body) }, true), 'category'),
  updateCategory: (id: string, body: UpdateCategoryPayload) => readRecord<CategoryRecord>(api<Envelope<ApiRecord>>(`/categories/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify(body) }, true), 'category'),
  deactivateCategory: async (id: string) => { await readData(api<Envelope<{ deleted: boolean }>>(`/categories/${encodeURIComponent(id)}`, { method: 'DELETE' }, true)) },

  getProducts: (params?: ListParams & { active?: boolean }) => {
    const query = new URLSearchParams(listQuery(params).slice(1))
    if (params?.active !== undefined) query.set('active', String(params.active))
    return readItems<ProductRecord>(api<Envelope<{ items: unknown[] }>>(`/products?${query}`, {}, true))
  },
  getProduct: (id: string) => readRecord<ProductRecord>(api<Envelope<ApiRecord>>(`/products/${encodeURIComponent(id)}`, {}, true), 'product'),
  createProduct: (body: CreateProductPayload) => readRecord<ProductRecord>(api<Envelope<ApiRecord>>('/products', { method: 'POST', body: JSON.stringify(body) }, true), 'product'),
  updateProduct: (id: string, body: UpdateProductPayload) => readRecord<ProductRecord>(api<Envelope<ApiRecord>>(`/products/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify(body) }, true), 'product'),
  deactivateProduct: async (id: string) => { await readData(api<Envelope<{ deleted: boolean }>>(`/products/${encodeURIComponent(id)}`, { method: 'DELETE' }, true)) },

  getMetrics: async () => {
    const rows = await readItems<Record<string, unknown>>(api<Envelope<{ items: unknown[] }>>('/metrics', {}, true))
    return rows.map((row) => ({
      metricDate: String(row.metricDate),
      pageViews: Number(row.pageViews),
      productViews: Number(row.productViews),
      whatsappClicks: Number(row.whatsappClicks),
    })) as MetricsRecord[]
  },

  getPublicStore: (slug: string) => readRecord<StoreRecord>(api<Envelope<ApiRecord>>(`/public/stores/${encodeURIComponent(slug)}`), 'store'),
  getPublicCategories: (slug: string, params?: ListParams) => readItems<CategoryRecord>(api<Envelope<{ items: unknown[] }>>(`/public/stores/${encodeURIComponent(slug)}/categories${listQuery(params)}`)),
  getPublicProducts: (slug: string, params?: ListParams & { category?: string }) => {
    const query = new URLSearchParams(listQuery(params).slice(1))
    if (params?.category) query.set('category', params.category)
    return readItems<ProductRecord>(api<Envelope<{ items: unknown[] }>>(`/public/stores/${encodeURIComponent(slug)}/products?${query}`))
  },
  getPublicProduct: (slug: string, productSlug: string) => readRecord<ProductRecord>(api<Envelope<ApiRecord>>(`/public/stores/${encodeURIComponent(slug)}/products/${encodeURIComponent(productSlug)}`), 'product'),
  postPublicEvent: (slug: string, body: { type: 'page_view' | 'product_view'; productId?: string } | { type: 'whatsapp_click' }) =>
    readData(api<Envelope<{ recorded: boolean }>>(`/public/stores/${encodeURIComponent(slug)}/events`, { method: 'POST', body: JSON.stringify(body) })),
}
