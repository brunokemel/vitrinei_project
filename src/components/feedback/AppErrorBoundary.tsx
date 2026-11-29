import { Component, type ErrorInfo, type ReactNode } from 'react'
import { AlertTriangle, RotateCcw } from 'lucide-react'

type Props = { children: ReactNode }
type State = { failed: boolean }

export class AppErrorBoundary extends Component<Props, State> {
  state: State = { failed: false }

  static getDerivedStateFromError(): State {
    return { failed: true }
  }

  componentDidCatch(_error: Error, _info: ErrorInfo) {
    // Error details stay out of the UI; production reporting can be added later.
  }

  render() {
    if (!this.state.failed) return this.props.children
    return <main role="alert" style={{minHeight:'70vh',display:'grid',placeContent:'center',justifyItems:'center',gap:14,padding:24,textAlign:'center',color:'#302d29'}}>
      <AlertTriangle size={28} color="#a74335"/>
      <h1 style={{margin:0,fontSize:24}}>Algo não saiu como esperado</h1>
      <p style={{maxWidth:420,color:'#777',lineHeight:1.6}}>Ocorreu um erro inesperado ao exibir esta página. Você pode tentar carregá-la novamente.</p>
      <button type="button" onClick={()=>window.location.reload()} style={{display:'inline-flex',alignItems:'center',gap:8,padding:'11px 16px',border:0,borderRadius:999,background:'#24221f',color:'#fff',font:'inherit',cursor:'pointer'}}><RotateCcw size={15}/> Recarregar página</button>
    </main>
  }
}
