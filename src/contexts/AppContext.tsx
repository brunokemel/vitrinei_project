import { createContext, useContext, useMemo, useState, type ReactNode } from 'react'
import type { CartLine, Product, Session } from '../types'
import { initialProducts } from '../features/products/data'
type AppContextValue = { user: Session; products: Product[]; cart: CartLine[]; signIn: (email: string, password: string, name?: string) => void; signOut: () => void; saveProduct: (product: Product) => void; deleteProduct: (id: string) => void; addToCart: (product: Product) => void; changeQuantity: (id: string, by: number) => void }
const AppContext = createContext<AppContextValue | null>(null)
function read<T>(key: string, fallback: T): T { try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) as T : fallback } catch { return fallback } }
export function AppProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<Session>(() => read('vitrinei-user', null))
  const [products, setProducts] = useState<Product[]>(() => read('vitrinei-products', initialProducts))
  const [cart, setCart] = useState<CartLine[]>(() => read('vitrinei-cart', []))
  const persist = <T,>(key: string, value: T) => { localStorage.setItem(key, JSON.stringify(value)) }
  const value = useMemo<AppContextValue>(() => ({ user, products, cart,
    signIn: (email, _password, name) => { const next = { name: name || email.split('@')[0], email }; setUser(next); persist('vitrinei-user', next) },
    signOut: () => { setUser(null); localStorage.removeItem('vitrinei-user') },
    saveProduct: product => setProducts(current => { const next = current.some(item => item.id === product.id) ? current.map(item => item.id === product.id ? product : item) : [product, ...current]; persist('vitrinei-products', next); return next }),
    deleteProduct: id => setProducts(current => { const next = current.filter(item => item.id !== id); persist('vitrinei-products', next); return next }),
    addToCart: product => setCart(current => { const found = current.find(item => item.product.id === product.id); const next = found ? current.map(item => item.product.id === product.id ? { ...item, quantity: item.quantity + 1 } : item) : [...current, { product, quantity: 1 }]; persist('vitrinei-cart', next); return next }),
    changeQuantity: (id, by) => setCart(current => { const next = current.map(item => item.product.id === id ? { ...item, quantity: item.quantity + by } : item).filter(item => item.quantity > 0); persist('vitrinei-cart', next); return next }),
  }), [user, products, cart])
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}
export function useApp() { const value = useContext(AppContext); if (!value) throw new Error('useApp precisa estar dentro de AppProvider'); return value }
