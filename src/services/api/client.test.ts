import { describe, expect, it } from 'vitest'
import { ApiError, apiMessage } from './client'

describe('central API error messages', () => {
  it('explains rate limits and contact delivery failures in user language', () => {
    expect(apiMessage(new ApiError(429, 'RATE_LIMITED'))).toContain('Aguarde')
    expect(apiMessage(new ApiError(503, 'CONTACT_EMAIL_UNAVAILABLE'))).toContain('e-mail')
  })

  it('explains request timeouts and network failures', () => {
    expect(apiMessage(new ApiError(0, 'REQUEST_TIMEOUT'))).toContain('demorou demais')
    expect(apiMessage(new ApiError(0, 'NETWORK_UNAVAILABLE'))).toContain('conectar')
  })
})
