import { Link } from 'react-router-dom'
import { AlertTriangle, LoaderCircle } from 'lucide-react'
import styled from 'styled-components'
import { apiMessage } from '../../services/api/client'

const StateBox = styled.div`padding:28px;border:1px solid #ece9e4;border-radius:14px;background:#fff;color:#777;font-size:13px;line-height:1.7;display:flex;align-items:flex-start;gap:11px;svg{flex:none;margin-top:2px}`
const SkeletonList = styled.div`display:grid;gap:12px;[data-skeleton]{height:72px;border:1px solid #ece9e4;border-radius:14px;background:linear-gradient(90deg,#f5f3ef 25%,#fbfaf8 38%,#f5f3ef 62%);background-size:400% 100%;animation:skeleton 1.4s ease infinite}@keyframes skeleton{0%{background-position:100% 0}100%{background-position:0 0}}@media(prefers-reduced-motion:reduce){[data-skeleton]{animation:none}}`

export function LoadingState({ label = 'Carregando…' }: { label?: string }) {
  return <StateBox role="status"><LoaderCircle size={17} className="spin"/>{label}</StateBox>
}

export function SkeletonState({ rows = 3, label = 'Carregando resultados…' }: { rows?: number; label?: string }) {
  return <SkeletonList role="status" aria-label={label}>{Array.from({length:rows},(_,index)=><div data-skeleton key={index}/>)}</SkeletonList>
}

export function ErrorState({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  const message = apiMessage(error)
  const isAuth = message.startsWith('Sua sessão expirou')
  return <StateBox role="alert"><AlertTriangle size={17} color="#a74335"/><div>{message}{isAuth&&<> <Link to="/login">Entrar novamente</Link></>}{onRetry&&<div><button type="button" onClick={onRetry} style={{marginTop:9,padding:0,border:0,background:'transparent',color:'#514333',font:'inherit',fontWeight:650,textDecoration:'underline',cursor:'pointer'}}>Tentar novamente</button></div>}</div></StateBox>
}

export function ErrorText({ error }: { error: unknown }) {
  return <p role="alert" style={{color:'#a74335',fontSize:13,lineHeight:1.6}}>{apiMessage(error)}</p>
}
