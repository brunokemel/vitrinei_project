import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const { signUpMock, confirmSignupMock } = vi.hoisted(() => ({ signUpMock: vi.fn(), confirmSignupMock: vi.fn() }))
vi.mock('../../contexts/AppContext', () => ({
  useApp: () => ({
    signIn: vi.fn(), signUp: signUpMock, resendSignup: vi.fn(), confirmSignup: confirmSignupMock, signOut: vi.fn(),
    recoverPassword: vi.fn(), updatePassword: vi.fn(), passwordRecovery: false, user: null,
  }),
}))

import { AuthPage } from './AuthPages'

describe('signup form', () => {
  afterEach(() => cleanup())
  beforeEach(() => { signUpMock.mockReset(); confirmSignupMock.mockReset() })

  it('shows the required name field and submits signup after validation', async () => {
    signUpMock.mockResolvedValue({ needsEmailConfirmation: true })
    render(<MemoryRouter initialEntries={['/cadastro']}><Routes>
      <Route path="/cadastro" element={<AuthPage mode="signup" />} />
      <Route path="/confirmacao-pendente" element={<AuthPage mode="pending" />} />
    </Routes></MemoryRouter>)

    fireEvent.click(screen.getByRole('button', { name: /criar conta/i }))
    expect(await screen.findByText('Informe seu nome.')).toBeInTheDocument()
    expect(signUpMock).not.toHaveBeenCalled()

    fireEvent.change(screen.getByPlaceholderText('Seu nome'), { target: { value: 'Maria da Silva' } })
    fireEvent.change(screen.getByPlaceholderText('voce@email.com'), { target: { value: 'maria@example.com' } })
    fireEvent.change(screen.getByPlaceholderText('Pelo menos 8 caracteres'), { target: { value: 'senha-segura-123' } })
    fireEvent.change(screen.getByPlaceholderText('Digite a senha novamente'), { target: { value: 'senha-segura-123' } })
    fireEvent.click(screen.getByRole('button', { name: /criar conta/i }))

    await waitFor(() => expect(signUpMock).toHaveBeenCalledWith('maria@example.com', 'senha-segura-123', 'Maria da Silva'))
    expect(await screen.findByText('Confirme seu e-mail para continuar.')).toBeInTheDocument()
  })

  it('submits the email confirmation code to Supabase', async () => {
    confirmSignupMock.mockRejectedValue(new Error('Código inválido'))
    render(<MemoryRouter initialEntries={[{ pathname: '/confirmacao-pendente', state: { email: 'maria@example.com' } }]}><AuthPage mode="pending" /></MemoryRouter>)

    fireEvent.change(screen.getByPlaceholderText('Digite o código do e-mail'), { target: { value: '29750288' } })
    fireEvent.click(screen.getByRole('button', { name: /confirmar e-mail/i }))

    await waitFor(() => expect(confirmSignupMock).toHaveBeenCalledWith('maria@example.com', '29750288'))
    expect(await screen.findByText('Código inválido')).toBeInTheDocument()
  })
})

