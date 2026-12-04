import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
const { app } = vi.hoisted(() => ({ app: { localDemo: true } }))
vi.mock('../../contexts/AppContext', () => ({ useApp: () => app }))
import { StoreLink } from './StoreLink'
const store = { id: 'local-store', name: 'Loja editada', slug: 'loja-editada' }

describe('link da vitrine', () => {
  afterEach(cleanup)
  it('navigates inside the demo router without reloading the in-memory store', () => {
    app.localDemo = true
    render(<MemoryRouter initialEntries={['/painel']}><Routes>
      <Route path="/painel" element={<StoreLink store={store} />} />
      <Route path="/loja/loja-editada" element={<h1>{store.name}</h1>} />
    </Routes></MemoryRouter>)
    const link = screen.getByRole('link', { name: /ver vitrine/i })
    expect(link).not.toHaveAttribute('target')
    fireEvent.click(link)
    expect(screen.getByRole('heading', { name: 'Loja editada' })).toBeInTheDocument()
  })
  it('preserves the new-tab behavior for the real storefront', () => {
    app.localDemo = false
    render(<MemoryRouter><StoreLink store={store} /></MemoryRouter>)
    expect(screen.getByRole('link', { name: /ver vitrine/i })).toHaveAttribute('target', '_blank')
  })
})
