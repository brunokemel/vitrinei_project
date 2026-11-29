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
  const value = hex.replace('#', '')
  if (!/^[\da-f]{6}$/i.test(value)) return '#ffffff'
  const channels = [0, 2, 4].map(index => Number.parseInt(value.slice(index, index + 2), 16) / 255)
    .map(channel => channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4)
  const luminance = channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722
  return luminance > 0.179 ? '#171512' : '#ffffff'
}
