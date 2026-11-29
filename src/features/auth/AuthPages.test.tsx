import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const { signUpMock } = vi.hoisted(() => ({ signUpMock: vi.fn() }))
vi.mock('../../contexts/AppContext', () => ({
  useApp: () => ({
    signIn: vi.fn(), signUp: signUpMock, resendSignup: vi.fn(), signOut: vi.fn(),
    recoverPassword: vi.fn(), updatePassword: vi.fn(), passwordRecovery: false, user: null,
  }),
}))

import { AuthPage } from './AuthPages'

describe('signup form', () => {
  beforeEach(() => signUpMock.mockReset())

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
})

