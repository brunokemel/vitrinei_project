import type { CartLine, StoreRecord } from '../../types'
import { formatPrice } from '../products/data'

export function buildWhatsAppUrl(store: Pick<StoreRecord, 'name' | 'whatsappNumber'>, cart: CartLine[]): string | null {
  if (!store.whatsappNumber || cart.length === 0) return null
  return `https://wa.me/${store.whatsappNumber}?text=${encodeURIComponent(buildWhatsAppMessage(store, cart))}`
}

export function buildWhatsAppMessage(store: Pick<StoreRecord, 'name'>, cart: CartLine[]): string {
  const subtotal = cart.reduce((total, line) => total + (line.product.promotionalPriceCents ?? line.product.priceCents) * line.quantity, 0)
  const lines = cart.map(({ product, quantity, selection }) => {
    const unitPrice = (product.promotionalPriceCents ?? product.priceCents) + (product.variants ?? []).reduce((sum, variant) => sum + (variant.options.find(option => option.id === selection?.variants[variant.id])?.additionalPriceCents ?? 0), 0)
    const details = [
      ...Object.entries(selection?.variants ?? {}).map(([id, optionId]) => {
        const variant = product.variants?.find(item => item.id === id)
        const option = variant?.options.find(item => item.id === optionId)
        return variant && option ? `${variant.name}: ${option.label}` : null
      }).filter((value): value is string => Boolean(value)),
      ...Object.entries(selection?.customFields ?? {}).map(([id, value]) => {
        const field = product.customFields?.find(item => item.id === id)
        return field ? `${field.label}: ${String(value)}` : null
      }).filter((value): value is string => Boolean(value)),
    ]
    const suffix = details.length ? `\n  ${details.join(' · ')}` : ''
    return `• ${quantity}x ${product.name}${suffix} — ${formatPrice(unitPrice * quantity)}`
  })
  return `Olá! Vim pela vitrine ${store.name} e gostaria de pedir:\n${lines.join('\n')}\n\nTotal: ${formatPrice(subtotal)}`
}
