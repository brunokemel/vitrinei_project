import { Link } from 'react-router-dom'
import { AlertTriangle, LoaderCircle } from 'lucide-react'
import styled from 'styled-components'
import { apiMessage } from '../../services/api/client'

const StateBox = styled.div`padding:28px;border:1px solid #ece9e4;border-radius:14px;background:#fff;color:#777;font-size:13px;line-height:1.7;display:flex;align-items:flex-start;gap:11px;svg{flex:none;margin-top:2px}`

export function LoadingState({ label = 'Carregando…' }: { label?: string }) {
  return <StateBox role="status"><LoaderCircle size={17} className="spin"/>{label}</StateBox>
}

export function ErrorState({ error }: { error: unknown }) {
  const message = apiMessage(error)
  const isAuth = message.startsWith('Sua sessão expirou')
  return <StateBox role="alert"><AlertTriangle size={17} color="#a74335"/><div>{message}{isAuth&&<> <Link to="/login">Entrar novamente</Link></>}</div></StateBox>
}

export function ErrorText({ error }: { error: unknown }) {
  return <p role="alert" style={{color:'#a74335',fontSize:13,lineHeight:1.6}}>{apiMessage(error)}</p>
}
