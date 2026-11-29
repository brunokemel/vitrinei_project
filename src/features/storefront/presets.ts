import type { BusinessCategory, StorefrontCorners, StorefrontFont, StorefrontTemplate, StorefrontTheme } from '../../types'

export type StorefrontPreset = {
  category: BusinessCategory
  label: string
  template: StorefrontTemplate
  primaryColor: string
  secondaryColor: string
  theme: StorefrontTheme
  font: StorefrontFont
  corners: StorefrontCorners
}

export const businessCategories: Array<{ value: BusinessCategory; label: string }> = [
  { value: 'fashion', label: 'Moda e acessórios' },
  { value: 'food', label: 'Alimentos e bebidas' },
  { value: 'beauty', label: 'Beleza e cuidados pessoais' },
  { value: 'home', label: 'Casa e decoração' },
  { value: 'jewelry', label: 'Joias e artesanato' },
  { value: 'general', label: 'Outro tipo de loja' },
]

export const productCategorySuggestions: Record<BusinessCategory, string[]> = {
  fashion: ['Blusas', 'Calças', 'Vestidos', 'Bolsas', 'Acessórios', 'Calçados', 'Moda íntima'],
  food: ['Bolos', 'Doces', 'Salgados', 'Marmitas', 'Bebidas', 'Pães', 'Combos'],
  beauty: ['Cuidados com a pele', 'Maquiagem', 'Cabelos', 'Perfumes', 'Unhas', 'Acessórios', 'Kits'],
  home: ['Decoração', 'Cozinha', 'Mesa posta', 'Organização', 'Iluminação', 'Têxteis', 'Móveis'],
  jewelry: ['Brincos', 'Colares', 'Anéis', 'Pulseiras', 'Joias personalizadas', 'Artesanato', 'Kits'],
  general: ['Mais vendidos', 'Novidades', 'Acessórios', 'Presentes', 'Kits', 'Promoções'],
}

export const storefrontTemplates: Array<{ value: StorefrontTemplate; label: string; description: string }> = [
  { value: 'grid', label: 'Grade visual', description: 'Destaque as fotos e facilite a exploração do catálogo.' },
  { value: 'quick-list', label: 'Lista rápida', description: 'Mostre imagem, nome, preço e ação em linhas compactas.' },
  { value: 'editorial', label: 'Vitrine editorial', description: 'Use mais espaço e imagens grandes para uma curadoria.' },
]

export const storefrontPresets: Record<BusinessCategory, StorefrontPreset> = {
  fashion: { category: 'fashion', label: 'Moda e acessórios', template: 'editorial', primaryColor: '#702f38', secondaryColor: '#28231f', theme: 'light', font: 'elegant', corners: 'rounded' },
  food: { category: 'food', label: 'Alimentos e bebidas', template: 'quick-list', primaryColor: '#a7442e', secondaryColor: '#34251f', theme: 'light', font: 'friendly', corners: 'rounded' },
  beauty: { category: 'beauty', label: 'Beleza e cuidados pessoais', template: 'grid', primaryColor: '#80516f', secondaryColor: '#30252f', theme: 'light', font: 'elegant', corners: 'rounded' },
  home: { category: 'home', label: 'Casa e decoração', template: 'editorial', primaryColor: '#52644d', secondaryColor: '#292d27', theme: 'light', font: 'modern', corners: 'straight' },
  jewelry: { category: 'jewelry', label: 'Joias e artesanato', template: 'editorial', primaryColor: '#8a6c31', secondaryColor: '#29251d', theme: 'light', font: 'elegant', corners: 'straight' },
  general: { category: 'general', label: 'Outro tipo de loja', template: 'grid', primaryColor: '#3c5b75', secondaryColor: '#242b32', theme: 'light', font: 'modern', corners: 'rounded' },
}

export function buttonTextColor(hex: string) {
  const luminance = relativeLuminance(hex)
  if (luminance === null) return '#ffffff'
  return contrastRatio(luminance, 0) >= contrastRatio(luminance, 1) ? '#000000' : '#ffffff'
}

/** Keep the chosen hue and adjust its displayed shade only when contrast is low. */
export function accessibleTextColor(hex: string, theme: StorefrontTheme) {
  const backgrounds = theme === 'dark' ? ['#191817', '#292621'] : ['#fffdf9', '#f4f0e7']
  return ensureContrast(hex, backgrounds, theme)
}

export function accessibleAccentColor(hex: string, theme: StorefrontTheme) {
  return accessibleTextColor(hex, theme)
}

function ensureContrast(hex: string, backgrounds: string[], theme: StorefrontTheme, minimum = 4.5) {
  if (!/^#[\da-f]{6}$/i.test(hex)) return theme === 'dark' ? '#f4f0e7' : '#24221f'
  const source = hex.toLowerCase()
  if (backgrounds.every(background => hasContrast(source, background, minimum))) return source

  const candidates = ['#000000', '#ffffff'].map(target => {
    let low = 0
    let high = 1
    for (let step = 0; step < 24; step++) {
      const amount = (low + high) / 2
      const color = mixHex(source, target, amount)
      if (backgrounds.every(background => hasContrast(color, background, minimum))) high = amount
      else low = amount
    }
    return { color: mixHex(source, target, high), amount: high }
  }).filter(candidate => backgrounds.every(background => hasContrast(candidate.color, background, minimum)))

  return candidates.sort((a, b) => a.amount - b.amount)[0]?.color ?? (theme === 'dark' ? '#f4f0e7' : '#24221f')
}

function mixHex(hex: string, target: string, amount: number) {
  const from = [1, 3, 5].map(index => Number.parseInt(hex.slice(index, index + 2), 16))
  const to = [1, 3, 5].map(index => Number.parseInt(target.slice(index, index + 2), 16))
  return `#${from.map((channel, index) => Math.round(channel + (to[index] - channel) * amount).toString(16).padStart(2, '0')).join('')}`
}

function hasContrast(foreground: string, background: string, minimum: number) {
  const foregroundLuminance = relativeLuminance(foreground)
  const backgroundLuminance = relativeLuminance(background)
  return foregroundLuminance !== null && backgroundLuminance !== null && contrastRatio(foregroundLuminance, backgroundLuminance) >= minimum
}

function contrastRatio(a: number, b: number) {
  const lighter = Math.max(a, b)
  const darker = Math.min(a, b)
  return (lighter + 0.05) / (darker + 0.05)
}

function relativeLuminance(hex: string) {
  const value = hex.replace('#', '')
  if (!/^[\da-f]{6}$/i.test(value)) return null
  const channels = [0, 2, 4].map(index => Number.parseInt(value.slice(index, index + 2), 16) / 255)
    .map(channel => channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4)
  return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722
}
