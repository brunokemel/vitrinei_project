import { useRef, useState } from 'react'
import { Check, ChevronRight, CreditCard, FlaskConical, RefreshCw, ShieldCheck } from 'lucide-react'
import styled from 'styled-components'
import { Button, Eyebrow, FieldLabel, Input } from '../../components/ui/Primitives'
import { isLocalDemoAvailable } from '../../services/demo/localDemo'
import { DemoBillingError, demoBillingRequest, type DemoCheckout, type DemoSession } from '../../services/demo/billingDemo'

const Grid = styled.div`display:grid;grid-template-columns:minmax(260px,340px) minmax(0,1fr);gap:24px;margin:26px 0;@media(max-width:900px){grid-template-columns:1fr}`
const Panel = styled.section`border:1px solid #e7e1d8;border-radius:18px;background:#fff;padding:26px;min-width:0;h2{font:26px Georgia,serif;margin:12px 0}p{font-size:14px;color:#70685f;line-height:1.65}.actions{display:flex;flex-wrap:wrap;gap:10px;margin-top:20px}code{overflow-wrap:anywhere;font-size:12px}.detail{display:grid;gap:12px;border-top:1px solid #eee8df;padding-top:16px;margin-top:16px}.detail small{display:block;color:#766e64;font-size:12px;margin-bottom:4px}.badge{display:inline-flex;align-items:center;gap:6px;padding:6px 9px;border-radius:8px;background:#f4ede2;color:#795f3d;font-size:11px;font-weight:700}.price{font:52px Georgia,serif;color:#31271e;margin:20px 0 5px}.price small{font:14px Arial,sans-serif;color:#777}.features{padding:14px 0;list-style:none;display:grid;gap:13px;font-size:13px;color:#62574a}.features li{display:flex;gap:9px}.result{border-radius:12px;background:#f5f3ef;padding:14px;margin-top:16px}.result.paid{background:#eaf5ef;color:#235942}a{color:#795c34;text-decoration:underline}`
const Notice = styled.div`display:flex;align-items:flex-start;gap:12px;padding:16px 20px;background:#fff8eb;border:1px solid #eadcc1;border-radius:13px;font-size:13px;line-height:1.6;color:#705c3b`
const states: Record<string, string> = { CREATING: 'Criando checkout de teste', AWAITING_PAYMENT: 'Aguardando pagamento de teste', PAID: 'Pagamento de teste aprovado', FAILED: 'Falha na criação', UNKNOWN: 'Resultado inconclusivo — confira no Mercado Pago' }

export default function DemoPaymentsPage() {
  const [session, setSession] = useState<DemoSession | null>(null)
  const [checkout, setCheckout] = useState<DemoCheckout | null>(null)
  const [paymentId, setPaymentId] = useState('')
  const [busy, setBusy] = useState('')
  const [feedback, setFeedback] = useState('')
  const [requestId, setRequestId] = useState<string | null>(null)
  const key = useRef(crypto.randomUUID())
  if (!isLocalDemoAvailable()) return <p>Laboratório disponível apenas na demonstração local.</p>

  // Cliques explícitos evitam gerar preferências ao montar a tela em StrictMode.
  // Uma falha inconclusiva mantém pedido/chave para recuperação, sem nova cobrança.
  const operate = async (label: string, work: () => Promise<void>) => {
    setBusy(label); setFeedback(''); setRequestId(null)
    try { await work() }
    catch (error) {
      if (error instanceof DemoBillingError) {
        if (error.checkout) setCheckout(error.checkout)
        setRequestId(error.requestId)
        const messages: Record<string, string> = {
          DEMO_API_UNAVAILABLE: 'Inicie npm run mp:demo na API e conecte novamente.',
          DEMO_REQUEST_TIMEOUT: 'A consulta demorou. Reconecte para recuperar o pedido antes de tentar novamente.',
          DEMO_TEST_SELLER_REQUIRED: 'Use a credencial de uma conta vendedora de teste em MP_DEMO_ACCESS_TOKEN.',
          DEMO_PAYMENT_MISMATCH: 'O pagamento informado não pertence a este teste ou não corresponde ao valor e à conta de teste.',
        }
        setFeedback(messages[error.code] || `A operação retornou ${error.code}.`)
      } else setFeedback('Não foi possível concluir a operação de teste.')
    } finally { setBusy('') }
  }
  const connect = () => operate('Conectando', async () => {
    const next = await demoBillingRequest<DemoSession>('/session')
    setSession(next)
    const existing = await demoBillingRequest<{ checkouts: DemoCheckout[] }>('/checkouts', next.token)
    setCheckout(existing.checkouts[existing.checkouts.length - 1] || null)
    if (!next.configured) setFeedback('Configure MP_DEMO_ACCESS_TOKEN no .env da API com a credencial da conta vendedora de teste e reinicie npm run mp:demo.')
  })
  const create = () => operate('Criando checkout', async () => {
    if (!session) return
    const result = await demoBillingRequest<{ checkout: DemoCheckout }>('/checkouts', session.token, { planId: session.plan.id }, key.current)
    setCheckout(result.checkout)
  })
  const refresh = () => operate('Consultando', async () => {
    if (!session || !checkout) return
    const result = await demoBillingRequest<{ checkout: DemoCheckout }>(`/checkouts/${checkout.id}/refresh`, session.token, { paymentId: paymentId.trim() })
    setCheckout(result.checkout)
  })

  return <>
    <Eyebrow>Laboratório local · Mercado Pago</Eyebrow>
    <h1 style={{ font: '38px Georgia,serif', margin: '12px 0' }}>Teste seu plano mensal.</h1>
    <p style={{ color: '#746b60', lineHeight: 1.7 }}>Abra o Checkout Pro com uma conta de teste e consulte o resultado aqui.</p>
    <Notice><ShieldCheck size={22} style={{ flexShrink: 0 }} /><span><strong>Ambiente exclusivo de testes.</strong> Use vendedor, comprador e cartão de teste do Mercado Pago. Este laboratório não altera sua loja nem ativa um plano real.</span></Notice>
    <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginTop: 20, flexWrap: 'wrap' }}>
      <Button type="button" $variant="outline" disabled={Boolean(busy)} onClick={() => void connect()}><FlaskConical size={16} />{busy === 'Conectando' ? busy : session ? 'Reconectar e recuperar testes' : 'Conectar ao laboratório'}</Button>
      <span role="status" style={{ fontSize: 12, color: session ? '#326546' : '#83796c' }}>{session ? 'API local conectada · Mercado Pago' : 'Aguardando conexão'}</span>
    </div>
    {feedback && <p role="alert" style={{ color: '#9a382c', lineHeight: 1.6 }}>{feedback}{requestId && <><br /><small>Requisição: {requestId}</small></>}</p>}
    <Grid>
      <Panel aria-labelledby="plan-demo-title" style={{ background: '#fcfaf6', borderColor: '#bba078' }}>
        <span className="badge"><FlaskConical size={13} /> PLANO DE TESTE</span>
        <h2 id="plan-demo-title">Plano mensal</h2>
        <div className="price">R$ 13,99<small>/mês</small></div>
        <p>Experimente o pagamento do plano pelo Mercado Pago. Renovação manual, sem débito automático.</p>
        <ul className="features"><li><Check size={16} /> Checkout Pro em uma conta de teste</li><li><Check size={16} /> Preço definido pelo backend</li><li><Check size={16} /> Consulta do pagamento no provedor</li></ul>
        <Button type="button" $variant="dark" style={{ width: '100%', marginTop: 20 }} disabled={!session?.configured || Boolean(busy) || Boolean(checkout)} onClick={() => void create()}><CreditCard size={17} />{busy === 'Criando checkout' ? busy : 'Gerar checkout de teste'}<ChevronRight size={16} /></Button>
      </Panel>
      <Panel aria-labelledby="payment-result-title">
        <span className="badge">RESULTADO DO TESTE</span><h2 id="payment-result-title">Acompanhe o pagamento</h2>
        {!checkout ? <p>Conecte ao laboratório e gere o checkout. O link e os identificadores aparecerão aqui.</p> : <>
          <div className={`result ${checkout.state === 'PAID' ? 'paid' : ''}`} role="status"><strong>{states[checkout.state] || checkout.state}</strong></div>
          <div className="detail"><div><small>Pedido de teste</small><code>{checkout.id}</code></div><div><small>Preferência Mercado Pago</small><code>{checkout.idPreferencia || 'Ainda não criada'}</code></div><div><small>Pagamento consultado</small><code>{checkout.payment ? `${checkout.payment.id} · ${checkout.payment.status}` : 'Ainda não consultado'}</code></div></div>
          {checkout.error && <p role="alert">{checkout.error.code}{checkout.error.outcomeUnknown && ' · Confira no Mercado Pago antes de iniciar outro teste.'}</p>}
          {checkout.linkPagamento && <div className="actions"><Button as="a" href={checkout.linkPagamento} target="_blank" rel="noopener noreferrer" $variant="dark">Abrir checkout de teste <ChevronRight size={16} /></Button></div>}
          {checkout.idPreferencia && <><p>Após pagar com o comprador de teste, copie o ID do pagamento no Mercado Pago e consulte abaixo. Abrir o checkout não confirma o pagamento.</p><FieldLabel>ID do pagamento de teste<Input value={paymentId} onChange={event => setPaymentId(event.target.value)} inputMode="numeric" placeholder="Ex.: 123456789" /></FieldLabel><div className="actions"><Button type="button" $variant="outline" disabled={Boolean(busy) || !/^\d{1,30}$/.test(paymentId.trim())} onClick={() => void refresh()}><RefreshCw size={15} />Consultar pagamento</Button></div></>}
          <div className="actions"><Button type="button" $variant="text" disabled={Boolean(busy) || !(checkout.state === 'PAID' || (checkout.state === 'FAILED' && !checkout.error?.outcomeUnknown))} onClick={() => { key.current = crypto.randomUUID(); setCheckout(null); setPaymentId(''); setFeedback('') }}>Novo teste</Button></div>
          {busy && <p role="status">{busy}…</p>}
        </>}
      </Panel>
    </Grid>
  </>
}
