import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const { signInCustomer, confirmCustomerCode } = vi.hoisted(() => ({ signInCustomer: vi.fn(), confirmCustomerCode: vi.fn() }))
vi.mock('../../contexts/AppContext', () => ({ useApp: () => ({ signInCustomer, confirmCustomerCode }) }))

import { CustomerLoginPage } from './CustomerAuthPages'

describe('acesso do cliente por e-mail', () => {
  afterEach(cleanup)
  beforeEach(() => { signInCustomer.mockReset(); confirmCustomerCode.mockReset(); localStorage.clear() })

  function submit() {
    render(<MemoryRouter><CustomerLoginPage /></MemoryRouter>)
    fireEvent.change(screen.getByLabelText('E-mail'), { target: { value: 'Cliente@example.com' } })
    fireEvent.click(screen.getByRole('button', { name: /enviar código de acesso/i }))
  }

  it('solicita o código sem senha e informa envio sem revelar existência da conta', async () => {
    signInCustomer.mockResolvedValue(undefined)
    submit()
    expect(await screen.findByRole('status')).toHaveTextContent('Se o endereço puder receber acesso')
    expect(signInCustomer).toHaveBeenCalledWith('cliente@example.com')
    expect(screen.queryByLabelText(/senha/i)).not.toBeInTheDocument()
  })

  it('trata falha 500 como indisponibilidade e não confirma envio', async () => {
    signInCustomer.mockRejectedValue({ status: 500, message: 'SMTP credentials: private detail' })
    submit()
    expect(await screen.findByRole('alert')).toHaveTextContent('O serviço de acesso por e-mail está indisponível')
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
    expect(screen.queryByText(/private detail|Confira o e-mail/)).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: /enviar código de acesso/i })).toBeEnabled()
  })

  it('orienta aguardar quando o provedor limita tentativas', async () => {
    signInCustomer.mockRejectedValue({ status: 429 })
    submit()
    expect(await screen.findByRole('alert')).toHaveTextContent('Muitas tentativas de acesso')
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  it('confirma código de oito dígitos e entra na conta sem senha', async () => {
    signInCustomer.mockResolvedValue(undefined)
    confirmCustomerCode.mockResolvedValue(undefined)
    render(<MemoryRouter><Routes>
      <Route path="/" element={<CustomerLoginPage />} />
      <Route path="/cliente/conta" element={<p>Conta autenticada</p>} />
    </Routes></MemoryRouter>)
    fireEvent.change(screen.getByLabelText('E-mail'), { target: { value: 'Cliente@example.com' } })
    fireEvent.click(screen.getByRole('button', { name: /enviar código de acesso/i }))
    fireEvent.change(await screen.findByLabelText('Código de acesso'), { target: { value: '1234 5678' } })
    fireEvent.click(screen.getByRole('button', { name: /confirmar e entrar/i }))
    expect(await screen.findByText('Conta autenticada')).toBeInTheDocument()
    expect(confirmCustomerCode).toHaveBeenCalledWith('cliente@example.com', '12345678')
  })

  it('mantém a tela de confirmação quando o código expirou e bloqueia reenvio imediato', async () => {
    signInCustomer.mockResolvedValue(undefined)
    confirmCustomerCode.mockRejectedValue({ status: 403 })
    submit()
    fireEvent.change(await screen.findByLabelText('Código de acesso'), { target: { value: '123456' } })
    fireEvent.click(screen.getByRole('button', { name: /confirmar e entrar/i }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Código inválido ou expirado')
    expect(screen.getByLabelText('Código de acesso')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /reenviar código em/i })).toBeDisabled()
    expect(signInCustomer).toHaveBeenCalledTimes(1)
  })

  it('não envia código incompleto e permite corrigir o e-mail', async () => {
    signInCustomer.mockResolvedValue(undefined)
    submit()
    fireEvent.change(await screen.findByLabelText('Código de acesso'), { target: { value: '123' } })
    fireEvent.click(screen.getByRole('button', { name: /confirmar e entrar/i }))
    expect(await screen.findByRole('alert')).toHaveTextContent('6 a 10 dígitos')
    expect(confirmCustomerCode).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: /usar outro e-mail/i }))
    expect(screen.getByLabelText('E-mail')).toBeInTheDocument()
    expect(screen.queryByLabelText('Código de acesso')).not.toBeInTheDocument()
  })
})
