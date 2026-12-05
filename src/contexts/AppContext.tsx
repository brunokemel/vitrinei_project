import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { AuthChangeEvent, Session } from '@supabase/supabase-js'
import type { CartLine, ProductRecord, ProductSelection, SessionUser } from '../types'
import { isSupabaseConfigured, publicAppUrl, requireSupabase, supabase } from '../services/auth/supabase'
import { isLocalDemoActive, isLocalDemoAvailable, localDemoSignIn, localDemoUser, setLocalDemoActive } from '../services/demo/localDemo'

type AppContextValue = {
  user: SessionUser | null
  authLoading: boolean
  localDemo: boolean
  passwordRecovery: boolean
  cart: CartLine[]
  signIn: (email: string, password: string) => Promise<void>
  signInCustomer: (email: string) => Promise<void>
  confirmCustomerCode: (email: string, token: string) => Promise<void>
  signInDemo: (username: string, password: string) => void
  signUp: (email: string, password: string, name: string) => Promise<{ needsEmailConfirmation: boolean }>
  resendSignup: (email: string) => Promise<void>
  confirmSignup: (email: string, token: string) => Promise<void>
  signOut: () => Promise<void>
  recoverPassword: (email: string) => Promise<void>
  updatePassword: (password: string) => Promise<void>
  addToCart: (product: ProductRecord, storeSlug: string, selection?: ProductSelection) => void
  changeQuantity: (id: string, by: number, storeSlug: string, selection?: ProductSelection) => void
  clearStoreCart: (storeSlug: string) => void
}

const AppContext = createContext<AppContextValue | null>(null)
function readCart(): CartLine[] {
  try { const raw = localStorage.getItem('vitrineii-cart'); return raw ? (JSON.parse(raw) as CartLine[]).filter(line => line.storeSlug !== 'demonstracao-casa-amora') : [] } catch { return [] }
}
function mapUser(session: Session | null): SessionUser | null {
  const user = session?.user
  if (!user?.email) return null
  return { id: user.id, email: user.email, name: String(user.user_metadata.name ?? user.email.split('@')[0]) }
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<SessionUser | null>(() => isLocalDemoActive() ? localDemoUser : null)
  const [localDemo, setLocalDemo] = useState(isLocalDemoActive)
  const [authLoading, setAuthLoading] = useState(true)
  const [passwordRecovery, setPasswordRecovery] = useState(false)
  const [cart, setCart] = useState<CartLine[]>(readCart)
  const clearStoreCart = useCallback((storeSlug: string) => setCart(current => current.filter(line => line.storeSlug !== storeSlug)), [])

  useEffect(() => {
    if (isLocalDemoActive()) { setAuthLoading(false); return }
    if (!supabase) { setAuthLoading(false); return }
    let active = true
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event: AuthChangeEvent, session) => {
      if (isLocalDemoActive()) return
      setUser(mapUser(session))
      if (session?.user && event !== 'SIGNED_OUT') setCart([])
      if (event === 'PASSWORD_RECOVERY') setPasswordRecovery(true)
      if (event === 'SIGNED_OUT') setPasswordRecovery(false)
      setAuthLoading(false)
    })
    void supabase.auth.getSession().then(({ data, error }) => {
      if (!active) return
      if (isLocalDemoActive()) { setAuthLoading(false); return }
      if (!error) { setUser(mapUser(data.session)); if (data.session) setCart([]) }
      setAuthLoading(false)
    })
    return () => { active = false; subscription.unsubscribe() }
  }, [])

  useEffect(() => { localStorage.setItem('vitrineii-cart', JSON.stringify(cart.filter(line => line.storeSlug !== 'demonstracao-casa-amora'))) }, [cart])

  const value = useMemo<AppContextValue>(() => ({
    user, authLoading, localDemo, passwordRecovery, cart,
    signIn: async (email, password) => {
      setLocalDemoActive(false)
      setLocalDemo(false)
      const { error } = await requireSupabase().auth.signInWithPassword({ email, password })
      if (error) throw error
    },
    signInCustomer: async email => {
      setLocalDemoActive(false)
      setLocalDemo(false)
      const emailRedirectTo = `${publicAppUrl || window.location.origin}/auth/callback?flow=customer`
      const { error } = await requireSupabase().auth.signInWithOtp({
        email,
        options: { emailRedirectTo, shouldCreateUser: true },
      })
      if (error) throw error
    },
    confirmCustomerCode: async (email, token) => {
      // O tipo email confirma tanto cadastro novo quanto acesso sem senha.
      // Só liberamos a navegação depois que o Supabase devolver uma sessão.
      const { data, error } = await requireSupabase().auth.verifyOtp({ email, token, type: 'email' })
      if (error) throw error
      if (!data.session) throw new Error('CUSTOMER_SESSION_REQUIRED')
      setPasswordRecovery(false)
    },
    signInDemo: (username, password) => {
      localDemoSignIn(username, password)
      setUser(localDemoUser)
      setLocalDemo(true)
      setPasswordRecovery(false)
      setCart([])
    },
    signUp: async (email, password, name) => {
      const redirectTo = `${publicAppUrl || window.location.origin}/auth/callback`
      const { data, error } = await requireSupabase().auth.signUp({ email, password, options: { data: { name }, emailRedirectTo: redirectTo } })
      if (error) throw error
      return { needsEmailConfirmation: !data.session }
    },
    resendSignup: async email => {
      const emailRedirectTo = `${publicAppUrl || window.location.origin}/auth/callback`
      const { error } = await requireSupabase().auth.resend({ type: 'signup', email, options: { emailRedirectTo } })
      if (error) throw error
    },
    confirmSignup: async (email, token) => {
      const { error } = await requireSupabase().auth.verifyOtp({ email, token, type: 'signup' })
      if (error) throw error
    },
    signOut: async () => {
      if (isLocalDemoActive()) {
        setLocalDemoActive(false)
        setLocalDemo(false)
        setUser(null)
        setCart([])
        return
      }
      const { error } = await requireSupabase().auth.signOut()
      if (error) throw error
      setCart([])
    },
    recoverPassword: async email => {
      const redirectTo = `${publicAppUrl || window.location.origin}/redefinir-senha`
      const { error } = await requireSupabase().auth.resetPasswordForEmail(email, { redirectTo })
      if (error) throw error
    },
    updatePassword: async password => {
      if (!passwordRecovery) throw new Error('Abra o link de recuperação enviado por e-mail antes de alterar a senha.')
      const { error } = await requireSupabase().auth.updateUser({ password })
      if (error) throw error
      setPasswordRecovery(false)
    },
    addToCart: (product, storeSlug, selection) => setCart(current => {
      const selectionKey = JSON.stringify(selection ?? { variants: {}, customFields: {} })
      const existing = current.find(line => line.product.id === product.id && line.storeSlug === storeSlug && JSON.stringify(line.selection ?? { variants: {}, customFields: {} }) === selectionKey)
      return existing
        ? current.map(line => line.product.id === product.id && line.storeSlug === storeSlug && JSON.stringify(line.selection ?? { variants: {}, customFields: {} }) === selectionKey ? { ...line, quantity: line.quantity + 1 } : line)
        : [...current, { product, quantity: 1, storeSlug, selection }]
    }),
    changeQuantity: (id, by, storeSlug, selection) => setCart(current => current.map(line => line.product.id === id && line.storeSlug === storeSlug && JSON.stringify(line.selection ?? {}) === JSON.stringify(selection ?? {}) ? { ...line, quantity: line.quantity + by } : line).filter(line => line.quantity > 0)),
    clearStoreCart,
  }), [user, authLoading, localDemo, passwordRecovery, cart, clearStoreCart])

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp() {
  const value = useContext(AppContext)
  if (!value) throw new Error('useApp precisa estar dentro de AppProvider')
  return value
}

export { isSupabaseConfigured, isLocalDemoAvailable }
