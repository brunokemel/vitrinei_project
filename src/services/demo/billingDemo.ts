export type DemoPlan = { id: string; name: string; priceCents: number; currency: string; renewal: 'manual' }
export type DemoSession = { token: string; plan: DemoPlan; sandbox: boolean; configured: boolean }
export type DemoCheckout = {
  id: string; state: string; idPreferencia: string | null; linkPagamento: string | null
  payment: { id: string; status: string } | null
  error: { code: string; outcomeUnknown: boolean } | null
}

// Laboratório separado da API comercial: token temporário local, sem JWT ou
// chave Mercado Pago no navegador. O servidor só aceita conta vendedora de teste.
const BASE = 'http://127.0.0.1:6544/api/demo/billing'
export class DemoBillingError extends Error {
  constructor(public code: string, public requestId: string | null, public checkout: DemoCheckout | null = null) { super(code) }
}

// POST nunca é repetido automaticamente. A chave é preservada após timeout.
export async function demoBillingRequest<T>(path: string, token?: string, body?: object, key?: string): Promise<T> {
  if (!import.meta.env.DEV || import.meta.env.MODE !== 'demo' || !['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname)) throw new DemoBillingError('DEMO_LOCALHOST_ONLY', null)
  const controller = new AbortController()
  const timer = window.setTimeout(() => controller.abort(), 30_000)
  try {
    const response = await fetch(`${BASE}${path}`, {
      method: body === undefined ? 'GET' : 'POST',
      headers: { ...(token ? { 'X-Demo-Token': token } : {}), ...(body === undefined ? {} : { 'Content-Type': 'application/json' }), ...(key ? { 'Idempotency-Key': key } : {}) },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      signal: controller.signal, credentials: 'omit', cache: 'no-store', redirect: 'error',
    })
    const result = await response.json()
    if (!response.ok || result.ok !== true) throw new DemoBillingError(result.data?.checkout?.error?.code || result.data?.error?.code || 'DEMO_REQUEST_FAILED', result.request_id || null, result.data?.checkout || null)
    return result.data as T
  } catch (error) {
    if (error instanceof DemoBillingError) throw error
    throw new DemoBillingError(controller.signal.aborted ? 'DEMO_REQUEST_TIMEOUT' : 'DEMO_API_UNAVAILABLE', null)
  } finally { window.clearTimeout(timer) }
}
