import { createBrowserRouter, Navigate, Outlet, useLocation } from 'react-router-dom'
import { useApp } from '../../contexts/AppContext'
import { PublicLayout } from '../../layouts/PublicLayout'
import { DashboardLayout } from '../../layouts/DashboardLayout'
import { LandingPage, ContentPage } from '../../pages/MarketingPages'
import { AuthCallbackPage, AuthPage } from '../../features/auth/AuthPages'
import { CustomerAccountPage, CustomerLoginPage } from '../../features/auth/CustomerAuthPages'
import { DiscoveryPage } from '../../features/discovery/DiscoveryPage'
import { StorefrontPage } from '../../features/storefront/StorefrontPage'
import { CategoriesPage, DashboardHome, DashboardInfoPage, MetricsPage, OnboardingPage, ProductsPage, ProductFormPage } from '../../features/dashboard/Pages'
import { LoadingState } from '../../components/feedback/ApiState'
import { lazy, Suspense } from 'react'

// O build de produção elimina este ramo e seu chunk de laboratório.
const DemoPaymentsPage = import.meta.env.DEV && import.meta.env.MODE === 'demo'
  ? lazy(() => import('../../features/payments-demo/DemoPaymentsPage'))
  : null

function RequireAuth(){const {user,authLoading}=useApp();const location=useLocation();if(authLoading)return <LoadingState label="Verificando sua sessão…"/>;return user?<Outlet/>:<Navigate to="/login" replace state={{from:location.pathname}}/>}
function RequireCustomerAuth(){const {user,authLoading}=useApp();if(authLoading)return <LoadingState label="Verificando seu acesso…"/>;return user?<Outlet/>:<Navigate to="/cliente/entrar" replace/>}
export const router=createBrowserRouter([{element:<PublicLayout/>,children:[{path:'/',element:<LandingPage/>},{path:'/explorar',element:<DiscoveryPage/>},{path:'/como-funciona',element:<ContentPage kind="como-funciona"/>},{path:'/planos',element:<ContentPage kind="planos"/>},{path:'/demonstracao',element:<ContentPage kind="demonstracao"/>},{path:'/login',element:<AuthPage mode="login"/>},{path:'/cliente/entrar',element:<CustomerLoginPage/>},{path:'/cliente/conta',element:<RequireCustomerAuth/>,children:[{index:true,element:<CustomerAccountPage/>}]},{path:'/cadastro',element:<AuthPage mode="signup"/>},{path:'/confirmar-email',element:<AuthPage mode="confirmAccount"/>},{path:'/auth/callback',element:<AuthCallbackPage/>},{path:'/confirmacao-pendente',element:<AuthPage mode="pending"/>},{path:'/recuperar-senha',element:<AuthPage mode="recover"/>},{path:'/redefinir-senha',element:<AuthPage mode="reset"/>},{path:'/termos',element:<ContentPage kind="termos"/>},{path:'/privacidade',element:<ContentPage kind="privacidade"/>},{path:'/contato',element:<ContentPage kind="contato"/>},{path:'/loja/:slug',element:<StorefrontPage/>},{path:'/loja/:slug/produto/:productSlug',element:<StorefrontPage/>}]},{element:<RequireAuth/>,children:[{path:'/onboarding',element:<OnboardingPage/>},{element:<DashboardLayout/>,children:[{path:'/painel',element:<DashboardHome/>},{path:'/painel/produtos',element:<ProductsPage/>},{path:'/painel/produtos/novo',element:<ProductFormPage/>},{path:'/painel/produtos/:id/editar',element:<ProductFormPage/>},{path:'/painel/categorias',element:<CategoriesPage/>},{path:'/painel/pedidos',element:<DashboardInfoPage/>},{path:'/painel/estatisticas',element:<MetricsPage/>},{path:'/painel/loja',element:<DashboardInfoPage/>},{path:'/painel/conta',element:<DashboardInfoPage/>},...(DemoPaymentsPage ? [{path:'/painel/pagamentos-demo',element:<Suspense fallback={<LoadingState label="Abrindo laboratório…"/>}><DemoPaymentsPage/></Suspense>}] : [])]}]},{path:'*',element:<Navigate to="/" replace/>}])
