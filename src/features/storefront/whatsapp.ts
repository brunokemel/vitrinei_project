import type { CartLine, StoreRecord } from '../../types'
import { formatPrice } from '../products/data'

export function buildWhatsAppUrl(store: Pick<StoreRecord, 'name' | 'whatsappNumber'>, cart: CartLine[]): string | null {
  if (!store.whatsappNumber || cart.length === 0) return null
  return `https://wa.me/${store.whatsappNumber}?text=${encodeURIComponent(buildWhatsAppMessage(store, cart))}`
}

export function buildWhatsAppMessage(store: Pick<StoreRecord, 'name'>, cart: CartLine[]): string {
  const subtotal = cart.reduce((total, line) => total + (line.product.promotionalPriceCents ?? line.product.priceCents) * line.quantity, 0)
  const lines = cart.map(({ product, quantity }) => {
    const unitPrice = product.promotionalPriceCents ?? product.priceCents
    return `• ${quantity}x ${product.name} — ${formatPrice(unitPrice * quantity)}`
  })
  return `Olá! Vim pela vitrine ${store.name} e gostaria de pedir:\n${lines.join('\n')}\n\nTotal: ${formatPrice(subtotal)}`
}
