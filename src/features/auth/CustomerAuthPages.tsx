import { useEffect, useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import styled from 'styled-components'
import { ArrowLeft, ArrowRight, Check, LogOut, Mail } from 'lucide-react'
import { useApp } from '../../contexts/AppContext'
import { Button, Eyebrow, FieldLabel, Input } from '../../components/ui/Primitives'

const Wrap = styled.main`min-height:calc(100vh - 78px);display:grid;grid-template-columns:1.05fr .95fr;max-width:1100px;margin:auto;padding:58px 28px;gap:70px;align-items:center;@media(max-width:760px){grid-template-columns:1fr;gap:35px;padding:38px 22px}`
const Copy = styled.div`h1{font-size:clamp(35px,5vw,54px);line-height:1.04;letter-spacing:-2.3px;margin:16px 0}p{color:#77736e;line-height:1.7;font-size:14px;max-width:430px}.benefit{display:flex;gap:10px;align-items:center;margin:13px 0;color:#57534d;font-size:13px}.benefit span{width:21px;height:21px;display:grid;place-items:center;border-radius:50%;background:#e8eee8;color:#4d7357}`
const Card = styled.section`background:#fff;border:1px solid #eeeae4;border-radius:18px;padding:30px;box-shadow:0 10px 35px #28241d08;h2{font-size:23px;letter-spacing:-.7px;margin:0 0 7px}.sub{font-size:13px;color:#807c76;margin:0 0 23px}form{display:grid;gap:16px}.foot{border-top:1px solid #eeece8;margin-top:21px;padding-top:18px;text-align:center;font-size:12px;color:#777}`

export function CustomerLoginPage() {
  const { signInCustomer, confirmCustomerCode } = useApp()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [sentEmail, setSentEmail] = useState('')
  const [token, setToken] = useState('')
  const [resendSeconds, setResendSeconds] = useState(0)
  const [message, setMessage] = useState('')
  const [success, setSuccess] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  // Evita reenvios imediatos; o limite efetivo continua sendo do Supabase.
  useEffect(() => {
    if (resendSeconds <= 0) return
    const timer = window.setTimeout(() => setResendSeconds(seconds => seconds - 1), 1000)
    return () => window.clearTimeout(timer)
  }, [resendSeconds])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting || resendSeconds > 0) return
    setMessage('')
    setSuccess(false)
    const normalizedEmail = email.trim().toLowerCase()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setMessage('Informe um e-mail válido para receber seu código de acesso.')
      return
    }
    setSubmitting(true)
    try {
      await signInCustomer(normalizedEmail)
      // Vincula o código ao endereço usado no envio, sem persistir o segredo.
      setSentEmail(normalizedEmail)
      setToken('')
      setResendSeconds(60)
      setSuccess(true)
      setMessage('Se o endereço puder receber acesso, enviaremos um código. Confira sua caixa de entrada e a pasta de spam.')
    } catch (error) {
      // Falhas do Auth/SMTP não indicam e-mail inválido. Não expomos detalhes
      // internos nem revelamos se o endereço já possui uma conta.
      const status = error && typeof error === 'object' && 'status' in error ? error.status : undefined
      setMessage(status === 429
        ? 'Muitas tentativas de acesso. Aguarde alguns minutos antes de solicitar outro código.'
        : 'O serviço de acesso por e-mail está indisponível no momento. Tente novamente mais tarde.')
    } finally {
      setSubmitting(false)
    }
  }

  async function confirm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting) return
    setSuccess(false)
    setMessage('')
    if (!/^\d{6,10}$/.test(token.trim())) {
      setMessage('Informe o código de 6 a 10 dígitos recebido por e-mail.')
      return
    }
    setSubmitting(true)
    try {
      await confirmCustomerCode(sentEmail, token.trim())
      setToken('')
      // Preserva o retorno para avaliação sem aceitar destinos externos.
      const returnTo = localStorage.getItem('vitrineii:review-return')
      localStorage.removeItem('vitrineii:review-return')
      navigate(returnTo?.startsWith('/loja/') && !returnTo.startsWith('//') ? returnTo : '/cliente/conta', { replace: true })
    } catch (error) {
      const status = error && typeof error === 'object' && 'status' in error ? error.status : undefined
      setMessage(status === 429
        ? 'Muitas tentativas de confirmação. Aguarde alguns minutos e tente novamente.'
        : status === 403 || status === 400 || status === 422
          ? 'Código inválido ou expirado. Confira o código ou solicite outro.'
          : 'Não foi possível confirmar seu acesso agora. Tente novamente.')
    } finally {
      setSubmitting(false)
    }
  }

  return <Wrap>
    <Copy><Eyebrow>Área do cliente</Eyebrow><h1>Entre com seu e-mail.</h1><p>Enviaremos um código para confirmar seu acesso. Você não precisa criar ou lembrar uma senha.</p><div className="benefit"><span><Check size={13}/></span>Acesso por código enviado ao seu e-mail</div><div className="benefit"><span><Check size={13}/></span>Uma conta simples para clientes da Vitrineii</div></Copy>
    <Card><h2>Acessar como cliente</h2><p className="sub">{sentEmail ? `Digite o código enviado para ${sentEmail}.` : 'Informe seu e-mail para receber o código de acesso.'}</p>
      {message && <p role={success ? 'status' : 'alert'} style={{color:success?'#4e7658':'#a74335',fontSize:13,lineHeight:1.6}}>{message}</p>}
      {sentEmail ? <>
        <form onSubmit={event => void confirm(event)}>
          <FieldLabel>Código de acesso<Input type="text" inputMode="numeric" autoComplete="one-time-code" required maxLength={10} value={token} onChange={event => setToken(event.target.value.replace(/\s/g, ''))} placeholder="Digite o código do e-mail" disabled={submitting} autoFocus /></FieldLabel>
          <Button $variant="dark" type="submit" disabled={submitting}>{submitting ? 'Confirmando…' : 'Confirmar e entrar'} <ArrowRight size={15}/></Button>
        </form>
        <form onSubmit={event => void submit(event)} style={{marginTop:12}}><Button $variant="text" type="submit" disabled={submitting || resendSeconds > 0}>{resendSeconds > 0 ? `Reenviar código em ${resendSeconds}s` : 'Reenviar código'}</Button></form>
        <Button $variant="text" type="button" disabled={submitting} onClick={() => { setSentEmail(''); setToken(''); setMessage(''); setSuccess(false) }}>Usar outro e-mail</Button>
      </> : <form onSubmit={event => void submit(event)}>
        <FieldLabel>E-mail<Input type="email" autoComplete="email" required value={email} onChange={event => setEmail(event.target.value)} placeholder="voce@email.com" disabled={submitting}/></FieldLabel>
        <Button $variant="dark" type="submit" disabled={submitting || resendSeconds > 0} style={{width:'100%',marginTop:5}}>{submitting ? 'Enviando…' : resendSeconds > 0 ? `Enviar código em ${resendSeconds}s` : 'Enviar código de acesso'} <Mail size={15}/></Button>
      </form>}
      <div className="foot">É lojista? <Link to="/login" style={{fontWeight:650,color:'#332f29'}}>Acesse sua área de vendas</Link></div><Link to="/" style={{display:'flex',alignItems:'center',justifyContent:'center',gap:6,marginTop:16,fontSize:12,color:'#777'}}><ArrowLeft size={13}/> Voltar ao início</Link>
    </Card>
  </Wrap>
}

export function CustomerAccountPage() {
  const { user, authLoading, signOut } = useApp()
  const navigate = useNavigate()
  const [error, setError] = useState('')
  if (authLoading) return <Wrap><Card><p role="status" className="sub">Verificando seu acesso…</p></Card></Wrap>
  if (!user) return <Navigate to="/cliente/entrar" replace />

  return <Wrap><Copy><Eyebrow>Conta de cliente</Eyebrow><h1>Seu acesso está confirmado.</h1><p>Você entrou com o e-mail <strong>{user.email}</strong>. Use esta conta para acessar recursos de cliente quando estiverem disponíveis.</p><div className="benefit"><span><Check size={13}/></span>Seu e-mail foi confirmado com segurança</div></Copy><Card><h2>Bem-vindo(a)</h2><p className="sub">{user.email}</p><p style={{fontSize:13,color:'#777',lineHeight:1.7}}>Os pedidos feitos diretamente pelo WhatsApp são tratados com cada loja e não ficam registrados como compras nesta conta.</p>{error&&<p role="alert" style={{color:'#a74335',fontSize:13}}>{error}</p>}<Button $variant="outline" type="button" style={{width:'100%',marginTop:8}} onClick={()=>{void signOut().then(()=>navigate('/cliente/entrar',{replace:true})).catch(()=>setError('Não foi possível encerrar a sessão. Tente novamente.'))}}>Sair da conta <LogOut size={15}/></Button><Link to="/" style={{display:'flex',alignItems:'center',justifyContent:'center',gap:6,marginTop:18,fontSize:12,color:'#777'}}>Voltar ao início <ArrowRight size={13}/></Link></Card></Wrap>
}
