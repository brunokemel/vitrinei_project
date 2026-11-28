import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import type { CartLine, ProductRecord, SessionUser } from '../types'
import { isSupabaseConfigured, publicAppUrl, requireSupabase, supabase } from '../services/auth/supabase'

type AppContextValue = {
  user: SessionUser | null
  authLoading: boolean
  cart: CartLine[]
  signIn: (email: string, password: string) => Promise<void>
  signUp: (email: string, password: string, name: string) => Promise<{ needsEmailConfirmation: boolean }>
  signOut: () => Promise<void>
  recoverPassword: (email: string) => Promise<void>
  updatePassword: (password: string) => Promise<void>
  addToCart: (product: ProductRecord, storeSlug: string) => void
  changeQuantity: (id: string, by: number, storeSlug: string) => void
}

const AppContext = createContext<AppContextValue | null>(null)
function readCart(): CartLine[] {
  try { const raw = localStorage.getItem('vitrineii-cart'); return raw ? JSON.parse(raw) as CartLine[] : [] } catch { return [] }
}
function mapUser(session: Session | null): SessionUser | null {
  const user = session?.user
  if (!user?.email) return null
  return { id: user.id, email: user.email, name: String(user.user_metadata.name ?? user.email.split('@')[0]) }
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<SessionUser | null>(null)
  const [authLoading, setAuthLoading] = useState(true)
  const [cart, setCart] = useState<CartLine[]>(readCart)

  useEffect(() => {
    if (!supabase) { setAuthLoading(false); return }
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(mapUser(session))
      setAuthLoading(false)
    })
    return () => subscription.unsubscribe()
  }, [])

  useEffect(() => { localStorage.setItem('vitrineii-cart', JSON.stringify(cart)) }, [cart])

  const value = useMemo<AppContextValue>(() => ({
    user,
    authLoading,
    cart,
    signIn: async (email, password) => {
      const { error } = await requireSupabase().auth.signInWithPassword({ email, password })
      if (error) throw error
    },
    signUp: async (email, password, name) => {
      const { data, error } = await requireSupabase().auth.signUp({ email, password, options: { data: { name } } })
      if (error) throw error
      return { needsEmailConfirmation: !data.session }
    },
    signOut: async () => {
      const { error } = await requireSupabase().auth.signOut()
      if (error) throw error
    },
    recoverPassword: async email => {
      const redirectTo = `${publicAppUrl || window.location.origin}/redefinir-senha`
      const { error } = await requireSupabase().auth.resetPasswordForEmail(email, { redirectTo })
      if (error) throw error
    },
    updatePassword: async password => {
      const { error } = await requireSupabase().auth.updateUser({ password })
      if (error) throw error
    },
    addToCart: (product, storeSlug) => setCart(current => {
      const existing = current.find(line => line.product.id === product.id && line.storeSlug === storeSlug)
      return existing
        ? current.map(line => line.product.id === product.id && line.storeSlug === storeSlug ? { ...line, quantity: line.quantity + 1 } : line)
        : [...current, { product, quantity: 1, storeSlug }]
    }),
    changeQuantity: (id, by, storeSlug) => setCart(current => current.map(line => line.product.id === id && line.storeSlug === storeSlug ? { ...line, quantity: line.quantity + by } : line).filter(line => line.quantity > 0)),
  }), [user, authLoading, cart])

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp() {
  const value = useContext(AppContext)
  if (!value) throw new Error('useApp precisa estar dentro de AppProvider')
  return value
}

export { isSupabaseConfigured }
