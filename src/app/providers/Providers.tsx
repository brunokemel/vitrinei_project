import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ThemeProvider } from 'styled-components'
import { RouterProvider } from 'react-router-dom'
import { AppProvider } from '../../contexts/AppContext'
import { theme } from '../../styles/theme'
import { GlobalStyle } from '../../styles/GlobalStyle'
import { router } from '../router/AppRouter'
const queryClient=new QueryClient({defaultOptions:{queries:{retry:1,staleTime:30_000,refetchOnWindowFocus:false}}})
export function Providers(){return <ThemeProvider theme={theme}><GlobalStyle/><QueryClientProvider client={queryClient}><AppProvider><RouterProvider router={router}/></AppProvider></QueryClientProvider></ThemeProvider>}
