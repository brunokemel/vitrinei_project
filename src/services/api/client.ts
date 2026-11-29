import { requireSupabase } from '../auth/supabase'

const baseUrl = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, '')
const prefix = '/api/v1/catalog'

export class ApiError extends Error {
  constructor(public status: number, public code: string, public requestId?: string) {
    super(code)
    this.name = 'ApiError'
  }
}

type ApiFailure = { ok?: false; error?: { code?: string; request_id?: string } }

export async function api<T>(path: string, init: RequestInit = {}, authenticated = false): Promise<T> {
  if (!baseUrl) throw new Error('Configure VITE_API_BASE_URL para conectar à API.')

  const headers = new Headers(init.headers)
  if (init.body && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json')

  if (authenticated) {
    const { data, error } = await requireSupabase().auth.getSession()
    if (error) throw error
    const accessToken = data.session?.access_token
    if (!accessToken) throw new ApiError(401, 'AUTH_REQUIRED')
    headers.set('Authorization', `Bearer ${accessToken}`)
  }

  const endpoint = path.startsWith('/api/v1/') ? path : `${prefix}${path}`
  const response = await fetch(`${baseUrl}${endpoint}`, { ...init, headers, cache: 'no-store' })
  const payload: unknown = response.status === 204 ? undefined : await response.json().catch(() => undefined)

  if (!response.ok) {
    const failure = payload as ApiFailure | undefined
    throw new ApiError(response.status, failure?.error?.code ?? `HTTP_${response.status}`, failure?.error?.request_id)
  }

  return payload as T
}

export function apiMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 401) return 'Sua sessão expirou. Entre novamente para continuar.'
    if (error.status === 404 || error.code === 'CATALOG_NOT_FOUND') return 'Esta loja ou produto não está disponível.'
    if (error.code === 'CATALOG_DISABLED') return 'O catálogo ainda está sendo habilitado. Tente novamente mais tarde.'
    if (error.code === 'IMAGE_UPLOAD_UNAVAILABLE') return 'O envio de imagens ainda não está configurado. Tente novamente mais tarde.'
    if (error.status === 503) return 'O serviço do catálogo está temporariamente indisponível. Tente novamente mais tarde.'
    if (error.code === 'PRODUCT_LIMIT_REACHED') return 'Você atingiu o limite de produtos ativos da sua loja.'
    if (error.code === 'CATEGORY_LIMIT_REACHED') return 'Você atingiu o limite de categorias da sua loja.'
    if (error.status === 409 || error.code === 'CONFLICT') return 'Esse endereço ou item acabou de ser reservado. Atualize os dados e tente novamente.'
    return 'Não foi possível concluir a solicitação. Tente novamente.'
  }
  return error instanceof Error ? error.message : 'Ocorreu um erro inesperado.'
}
