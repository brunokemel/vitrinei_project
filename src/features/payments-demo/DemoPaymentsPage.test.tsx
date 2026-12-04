import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
const { request } = vi.hoisted(() => ({ request: vi.fn() }))
vi.mock('../../services/demo/localDemo', () => ({ isLocalDemoAvailable: () => true }))
vi.mock('../../services/demo/billingDemo', async importOriginal => {
  const original = await importOriginal<typeof import('../../services/demo/billingDemo')>()
  return { ...original, demoBillingRequest: request }
})
import DemoPaymentsPage from './DemoPaymentsPage'
import DemoPaymentCard from './DemoPaymentCard'
import { DemoBillingError, type DemoCheckout, type DemoPlan } from '../../services/demo/billingDemo'

const plan: DemoPlan = { id: 'starter', name: 'Plano mensal', priceCents: 1399, currency: 'BRL', renewal: 'manual' }
const checkout: DemoCheckout = { id: 'run-demo', state: 'AWAITING_PAYMENT', idPreferencia: 'pref-demo', linkPagamento: 'https://sandbox.mercadopago.com.br/checkout/v1/redirect?pref_id=pref-demo', payment: null, error: null }

// Rede simulada: montar tela/card nunca deve criar preferência ou consultar conta.
describe('laboratório Mercado Pago', () => {
  afterEach(cleanup)
  beforeEach(() => {
    request.mockReset()
    request.mockImplementation(async (path: string) => path === '/session' ? { token: 'session-token', plan, sandbox: true, configured: true } : { checkouts: [] })
  })

  it('shows a dashboard card with price and link without calling the provider', () => {
    render(<MemoryRouter><DemoPaymentCard /></MemoryRouter>)
    expect(screen.getByRole('heading', { name: /teste o pagamento do seu plano/i })).toBeInTheDocument()
    expect(screen.getByText('R$ 13,99')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /testar pagamento/i })).toHaveAttribute('href', '/painel/pagamentos-demo')
    expect(request).not.toHaveBeenCalled()
  })

  it('requires explicit connection and sends only the server plan and idempotency key', async () => {
    render(<DemoPaymentsPage />)
    expect(request).not.toHaveBeenCalled()
    expect(screen.getByRole('button', { name: /gerar checkout de teste/i })).toBeDisabled()
    fireEvent.click(screen.getByRole('button', { name: /conectar ao laboratório/i }))
    await waitFor(() => expect(screen.getByRole('button', { name: /gerar checkout de teste/i })).toBeEnabled())
    request.mockResolvedValue({ checkout })
    fireEvent.click(screen.getByRole('button', { name: /gerar checkout de teste/i }))
    expect(await screen.findByText('pref-demo')).toBeInTheDocument()
    expect(request).toHaveBeenLastCalledWith('/checkouts', 'session-token', { planId: 'starter' }, expect.any(String))
    expect(screen.getByRole('link', { name: /abrir checkout de teste/i })).toHaveAttribute('href', checkout.linkPagamento)
  })

  it('explains missing test credentials and keeps generation disabled', async () => {
    request.mockImplementation(async (path: string) => path === '/session' ? { token: 'session-token', plan, sandbox: true, configured: false } : { checkouts: [] })
    render(<DemoPaymentsPage />)
    fireEvent.click(screen.getByRole('button', { name: /conectar ao laboratório/i }))
    expect(await screen.findByRole('alert')).toHaveTextContent('MP_DEMO_ACCESS_TOKEN')
    expect(screen.getByRole('button', { name: /gerar checkout de teste/i })).toBeDisabled()
  })

  it('preserves an inconclusive checkout and blocks a new attempt', async () => {
    render(<DemoPaymentsPage />)
    fireEvent.click(screen.getByRole('button', { name: /conectar ao laboratório/i }))
    await waitFor(() => expect(screen.getByRole('button', { name: /gerar checkout de teste/i })).toBeEnabled())
    request.mockRejectedValue(new DemoBillingError('MP_TIMEOUT', 'req-1', { ...checkout, state: 'UNKNOWN', idPreferencia: null, linkPagamento: null, error: { code: 'MP_TIMEOUT', outcomeUnknown: true } }))
    fireEvent.click(screen.getByRole('button', { name: /gerar checkout de teste/i }))
    expect(await screen.findByText('run-demo')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /novo teste/i })).toBeDisabled()
    expect(screen.getByRole('button', { name: /gerar checkout de teste/i })).toBeDisabled()
  })

  it('recovers checkout and only reads payment after explicit input and click', async () => {
    request.mockImplementation(async (path: string) => {
      if (path === '/session') return { token: 'session-token', plan, sandbox: true, configured: true }
      if (path === '/checkouts') return { checkouts: [checkout] }
      return { checkout: { ...checkout, state: 'PAID', payment: { id: '123', status: 'approved' } } }
    })
    render(<DemoPaymentsPage />)
    fireEvent.click(screen.getByRole('button', { name: /conectar ao laboratório/i }))
    expect(await screen.findByText('pref-demo')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /consultar pagamento/i })).toBeDisabled()
    fireEvent.change(screen.getByLabelText(/id do pagamento de teste/i), { target: { value: '123' } })
    await waitFor(() => expect(screen.getByRole('button', { name: /consultar pagamento/i })).toBeEnabled())
    fireEvent.click(screen.getByRole('button', { name: /consultar pagamento/i }))
    expect(await screen.findByText('Pagamento de teste aprovado')).toBeInTheDocument()
    expect(request).toHaveBeenLastCalledWith('/checkouts/run-demo/refresh', 'session-token', { paymentId: '123' })
    expect(screen.queryByRole('button', { name: /simular confirmação/i })).not.toBeInTheDocument()
  })
})
