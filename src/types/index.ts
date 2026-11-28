export type Product = { id: string; name: string; slug: string; category: string; price: number; image: string; description: string; status: 'Publicado' | 'Rascunho' }
export type Session = { name: string; email: string } | null
export type CartLine = { product: Product; quantity: number }
