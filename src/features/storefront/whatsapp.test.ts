import { describe, expect, it } from 'vitest'
import { buildWhatsAppUrl } from './whatsapp'
import type { CartLine, ProductRecord } from '../../types'

const product: ProductRecord = {
  id: 'product-1', name: 'Caneca artesanal', slug: 'caneca-artesanal', priceCents: 4990,
  promotionalPriceCents: 4290, categoryId: null, imagePath: null,
  availabilityStatus: 'available', isFeatured: false, isActive: true, displayOrder: 0,
}

describe('buildWhatsAppUrl', () => {
  it('uses the store number and encodes item, quantity, promotional price and total', () => {
    const cart: CartLine[] = [{ product, quantity: 2, storeSlug: 'atelie-da-ana' }]
    const url = buildWhatsAppUrl({ name: 'Ateliê da Ana', whatsappNumber: '5511999999999' }, cart)
    expect(url).toMatch(/^https:\/\/wa\.me\/5511999999999\?text=/)
    const message = decodeURIComponent(new URL(url!).searchParams.get('text')!)
    expect(message).toContain('2x Caneca artesanal')
    expect(message).toContain('R$ 85,80')
    expect(message).toContain('Ateliê da Ana')
    expect(message).not.toContain('email')
  })

  it('does not create a link for an empty cart', () => {
    expect(buildWhatsAppUrl({ name: 'Loja', whatsappNumber: '5511999999999' }, [])).toBeNull()
  })
})

