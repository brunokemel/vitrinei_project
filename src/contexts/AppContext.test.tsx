import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const { verifyOtp } = vi.hoisted(() => ({ verifyOtp: vi.fn() }))
vi.mock('../services/auth/supabase', () => ({
  isSupabaseConfigured: true, publicAppUrl: 'https://vitrineii.com.br', supabase: null,
  requireSupabase: () => ({ auth: { verifyOtp } }),
}))

import { AppProvider, useApp } from './AppContext'

describe('confirmação do código do cliente', () => {
  beforeEach(() => { verifyOtp.mockReset(); localStorage.clear() })
  afterEach(cleanup)

  it('valida no Supabase como email e exige sessão', async () => {
    verifyOtp.mockResolvedValue({ data: { session: { access_token: 'test-token' } }, error: null })
    const { result } = renderHook(() => useApp(), { wrapper: AppProvider })
    await act(async () => { await result.current.confirmCustomerCode('cliente@example.com', '12345678') })
    expect(verifyOtp).toHaveBeenCalledWith({ email: 'cliente@example.com', token: '12345678', type: 'email' })
  })

  it('rejeita resposta sem sessão e erro de código expirado', async () => {
    const { result } = renderHook(() => useApp(), { wrapper: AppProvider })
    verifyOtp.mockResolvedValue({ data: { session: null }, error: null })
    await expect(result.current.confirmCustomerCode('cliente@example.com', '123456')).rejects.toThrow('CUSTOMER_SESSION_REQUIRED')
    const error = new Error('Token expired')
    verifyOtp.mockResolvedValue({ data: { session: null }, error })
    await expect(result.current.confirmCustomerCode('cliente@example.com', '123456')).rejects.toBe(error)
  })
})
