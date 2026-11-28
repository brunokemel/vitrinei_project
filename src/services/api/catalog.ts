import { api } from './client'
import type {
  CategoryRecord,
  CreateCategoryPayload,
  CreateProductPayload,
  CreateStorePayload,
  MetricsResponse,
  ProductRecord,
  StoreRecord,
  UpdateCategoryPayload,
  UpdateProductPayload,
  UpdateStorePayload,
} from '../../types'

type ListParams = { limit?: number; offset?: number }
const listQuery = ({ limit = 50, offset = 0 }: ListParams = {}) => `?limit=${Math.min(100, Math.max(1, limit))}&offset=${Math.max(0, offset)}`

export const catalogApi = {
  getMyStore: () => api<StoreRecord>('/stores/me', {}, true),
  createStore: (body: CreateStorePayload) => api<StoreRecord>('/stores', { method: 'POST', body: JSON.stringify(body) }, true),
  updateMyStore: (body: UpdateStorePayload) => api<StoreRecord>('/stores/me', { method: 'PATCH', body: JSON.stringify(body) }, true),
  checkSlug: (slug: string) => api<{ available: boolean }>(`/stores/check-slug?slug=${encodeURIComponent(slug)}`, {}, true),

  getCategories: (params?: ListParams) => api<CategoryRecord[]>(`/categories${listQuery(params)}`, {}, true),
  createCategory: (body: CreateCategoryPayload) => api<CategoryRecord>('/categories', { method: 'POST', body: JSON.stringify(body) }, true),
  updateCategory: (id: string, body: UpdateCategoryPayload) => api<CategoryRecord>(`/categories/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify(body) }, true),
  deactivateCategory: (id: string) => api<void>(`/categories/${encodeURIComponent(id)}`, { method: 'DELETE' }, true),

  getProducts: (params?: ListParams & { active?: boolean }) => {
    const query = new URLSearchParams(listQuery(params).slice(1))
    if (params?.active !== undefined) query.set('active', String(params.active))
    return api<ProductRecord[]>(`/products?${query}`, {}, true)
  },
  getProduct: (id: string) => api<ProductRecord>(`/products/${encodeURIComponent(id)}`, {}, true),
  createProduct: (body: CreateProductPayload) => api<ProductRecord>('/products', { method: 'POST', body: JSON.stringify(body) }, true),
  updateProduct: (id: string, body: UpdateProductPayload) => api<ProductRecord>(`/products/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify(body) }, true),
  deactivateProduct: (id: string) => api<void>(`/products/${encodeURIComponent(id)}`, { method: 'DELETE' }, true),

  getMetrics: () => api<MetricsResponse>('/metrics', {}, true),

  getPublicStore: (slug: string) => api<StoreRecord>(`/public/stores/${encodeURIComponent(slug)}`),
  getPublicCategories: (slug: string, params?: ListParams) => api<CategoryRecord[]>(`/public/stores/${encodeURIComponent(slug)}/categories${listQuery(params)}`),
  getPublicProducts: (slug: string, params?: ListParams & { category?: string }) => {
    const query = new URLSearchParams(listQuery(params).slice(1))
    if (params?.category) query.set('category', params.category)
    return api<ProductRecord[]>(`/public/stores/${encodeURIComponent(slug)}/products?${query}`)
  },
  getPublicProduct: (slug: string, productSlug: string) => api<ProductRecord>(`/public/stores/${encodeURIComponent(slug)}/products/${encodeURIComponent(productSlug)}`),
  postPublicEvent: (slug: string, body: { type: 'page_view' | 'product_view'; productId?: string } | { type: 'whatsapp_click' }) =>
    api<void>(`/public/stores/${encodeURIComponent(slug)}/events`, { method: 'POST', body: JSON.stringify(body) }),
}
