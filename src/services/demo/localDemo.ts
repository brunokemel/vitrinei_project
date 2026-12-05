import type { CategoryRecord, CreateCategoryPayload, CreateProductPayload, MetricsRecord, ProductRecord, SessionUser, StoreRecord, UpdateCategoryPayload, UpdateProductPayload } from '../../types'

const allowedHosts = new Set(['localhost', '127.0.0.1', '[::1]'])

export const isLocalDemoAvailable = () => import.meta.env.DEV && import.meta.env.MODE === 'demo' && typeof window !== 'undefined' && allowedHosts.has(window.location.hostname)

let active = isLocalDemoAvailable()

export const isLocalDemoActive = () => active
export const setLocalDemoActive = (value: boolean) => {
  active = value && isLocalDemoAvailable()
}

export const localDemoUser: SessionUser = {
  id: 'local-demo-user',
  email: 'devkemel@localhost',
  name: 'Dev Kemel',
}
const demoImageUrls = new Map<string, string>()
export const registerLocalDemoImage = (path: string, url: string) => demoImageUrls.set(path, url)
export const getLocalDemoImageUrl = (path: string) => demoImageUrls.get(path) ?? null

export const localDemoStore: StoreRecord = {
  id: 'local-demo-store',
  name: 'Ateliê da Ana',
  slug: 'atelie-da-ana-demo',
  description: 'Peças artesanais feitas com cuidado para deixar o dia a dia mais especial.',
  whatsappNumber: '5511999999999',
  primaryColor: '#702f38',
  secondaryColor: '#28231f',
  status: 'active',
  plan: 'Demonstração',
  subscriptionStatus: 'trialing',
  trialEndsAt: '2027-12-31T23:59:59.000Z',
  currentPeriodEnd: '2027-12-31T23:59:59.000Z',
}
// A demo já nasce com uma loja pronta, assim como categorias e produtos. Não
// exige onboarding/API; recarregar apenas restaura os dados iniciais da demo.
let currentStore = { ...localDemoStore }

export function getLocalDemoStore(): StoreRecord {
  return { ...currentStore }
}

export function createLocalDemoStore(input: Pick<StoreRecord, 'name' | 'slug' | 'whatsappNumber'> & Partial<Pick<StoreRecord, 'city' | 'stateCode' | 'offersDelivery'>> & { description?: string }): StoreRecord {
  currentStore = { ...localDemoStore, ...input }
  Object.assign(localDemoStore, currentStore)
  return { ...currentStore }
}

export function updateLocalDemoStore(patch: Partial<StoreRecord>): StoreRecord {
  currentStore = { ...currentStore, ...patch }
  Object.assign(localDemoStore, currentStore)
  return { ...currentStore }
}

let nextDemoId = 1
const newDemoId = (kind: string) => `local-${kind}-${nextDemoId++}`

export function createLocalDemoCategory(input: CreateCategoryPayload): CategoryRecord {
  const category = { ...input, id: newDemoId('category'), isActive: true }
  localDemoCategories.push(category)
  return { ...category }
}
export function updateLocalDemoCategory(id: string, patch: UpdateCategoryPayload): CategoryRecord {
  const index = localDemoCategories.findIndex(category => category.id === id)
  if (index < 0) throw new Error('Categoria local não encontrada.')
  localDemoCategories[index] = { ...localDemoCategories[index], ...patch }
  return { ...localDemoCategories[index] }
}
export function deactivateLocalDemoCategory(id: string) {
  updateLocalDemoCategory(id, { isActive: false })
}

function resolveLocalDemoCategory(name?: string | null, categoryId?: string | null) {
  if (!name?.trim()) return localDemoCategories.find(item => item.id === categoryId) ?? null
  const trimmed = name.trim()
  const slug = trimmed.toLocaleLowerCase('pt-BR').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
  if (!slug) throw new Error('Informe uma categoria com letras ou números.')
  const existing = localDemoCategories.find(item => item.slug === slug)
  if (existing) {
    existing.isActive = true
    return existing
  }
  const created = { id: newDemoId('category'), name: trimmed, slug, displayOrder: localDemoCategories.length, isActive: true }
  localDemoCategories.push(created)
  return created
}

export function createLocalDemoProduct(input: CreateProductPayload): ProductRecord {
  const category = resolveLocalDemoCategory(input.categoryName, input.categoryId)
  const { categoryName: _categoryName, ...fields } = input
  const product = { ...fields, categoryId: category?.id ?? null, id: newDemoId('product'), category }
  localDemoProducts.push(product)
  return { ...product }
}
export function getLocalDemoProduct(id: string) {
  const product = localDemoProducts.find(item => item.id === id)
  if (!product) throw new Error('Produto de demonstração não encontrado.')
  return { ...product }
}
export function updateLocalDemoProduct(id: string, patch: UpdateProductPayload): ProductRecord {
  const index = localDemoProducts.findIndex(product => product.id === id)
  if (index < 0) throw new Error('Produto local não encontrado.')
  const { categoryName, ...fields } = patch
  const updated = { ...localDemoProducts[index], ...fields }
  if (categoryName !== undefined) {
    const category = resolveLocalDemoCategory(categoryName)
    updated.categoryId = category?.id ?? null
    updated.category = category
  } else updated.category = localDemoCategories.find(item => item.id === updated.categoryId) ?? null
  localDemoProducts[index] = updated
  return { ...updated }
}
export function deactivateLocalDemoProduct(id: string) {
  updateLocalDemoProduct(id, { isActive: false })
}

export function getLocalDemoPublicProduct(slug: string) {
  const product = localDemoProducts.find(item => item.slug === slug && item.isActive)
  if (!product) throw new Error('Produto de demonstração não encontrado.')
  return { ...product }
}

export function isLocalDemoSlugAvailable(slug: string) {
  return slug !== currentStore.slug
}

export const localDemoCategories: CategoryRecord[] = [
  { id: 'local-category-bolsas', name: 'Bolsas', slug: 'bolsas', displayOrder: 0, isActive: true },
  { id: 'local-category-acessorios', name: 'Acessórios', slug: 'acessorios', displayOrder: 1, isActive: true },
  { id: 'local-category-arquivo', name: 'Coleção anterior', slug: 'colecao-anterior', displayOrder: 2, isActive: false },
]

export const localDemoProducts: ProductRecord[] = [
  { id: 'local-product-bolsa', name: 'Bolsa Aurora', slug: 'bolsa-aurora', description: 'Bolsa artesanal em tecido natural, com forro interno.', priceCents: 18990, promotionalPriceCents: 16990, categoryId: localDemoCategories[0].id, category: localDemoCategories[0], imagePath: null, availabilityStatus: 'available', isFeatured: true, isActive: true, displayOrder: 0 },
  { id: 'local-product-carteira', name: 'Carteira Serena', slug: 'carteira-serena', description: 'Compacta, leve e feita à mão.', priceCents: 7990, categoryId: localDemoCategories[1].id, category: localDemoCategories[1], imagePath: null, availabilityStatus: 'available', isFeatured: false, isActive: true, displayOrder: 1 },
  { id: 'local-product-necessaire', name: 'Necessaire Floral', slug: 'necessaire-floral', description: 'Estampa floral com acabamento impermeável.', priceCents: 5990, categoryId: localDemoCategories[1].id, category: localDemoCategories[1], imagePath: null, availabilityStatus: 'available', isFeatured: false, isActive: true, displayOrder: 2 },
  { id: 'local-product-inativo', name: 'Bolsa Mini', slug: 'bolsa-mini', description: 'Peça de demonstração inativa.', priceCents: 11990, categoryId: localDemoCategories[0].id, category: localDemoCategories[0], imagePath: null, availabilityStatus: 'unavailable', isFeatured: false, isActive: false, displayOrder: 3 },
]

export const localDemoMetrics: MetricsRecord[] = [
  { metricDate: '2026-11-28', pageViews: 86, productViews: 34, cartAdds: 18, whatsappClicks: 12 },
  { metricDate: '2026-11-27', pageViews: 73, productViews: 29, cartAdds: 14, whatsappClicks: 9 },
  { metricDate: '2026-11-26', pageViews: 61, productViews: 25, cartAdds: 11, whatsappClicks: 7 },
]

export function localDemoSignIn(username: string, password: string) {
  if (!isLocalDemoAvailable()) throw new Error('O acesso de demonstração só funciona em localhost no modo de desenvolvimento.')
  if (username.trim() !== 'devkemel' || password !== '12345') throw new Error('Usuário ou senha de demonstração incorretos.')
  setLocalDemoActive(true)
}
