import React from 'react'
import ReactDOM from 'react-dom/client'
import { Providers } from './app/providers/Providers'
import { AppErrorBoundary } from './components/feedback/AppErrorBoundary'
import './styles/app.css'
ReactDOM.createRoot(document.getElementById('root')!).render(<React.StrictMode><AppErrorBoundary><Providers/></AppErrorBoundary></React.StrictMode>)
