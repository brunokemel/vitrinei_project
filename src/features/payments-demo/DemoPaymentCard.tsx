import { Link } from 'react-router-dom'
import { ArrowUpRight, CreditCard } from 'lucide-react'
import styled from 'styled-components'
import { Button, Eyebrow } from '../../components/ui/Primitives'
import { isLocalDemoAvailable } from '../../services/demo/localDemo'

const Card = styled.section`
  display:flex;align-items:center;justify-content:space-between;gap:24px;
  margin-bottom:24px;padding:26px;border:1px solid #cfb995;border-radius:18px;
  background:linear-gradient(120deg,#fcf7ee,#fff);color:#302a23;
  h2{font:28px Georgia,serif;margin:10px 0}p{max-width:560px;margin:0;color:#716657;font-size:14px;line-height:1.6}
  .price{font:36px Georgia,serif;white-space:nowrap}.price small{font:13px Arial,sans-serif;color:#716657}
  .actions{display:grid;gap:14px;justify-items:end}
  @media(max-width:680px){align-items:flex-start;flex-direction:column;.actions{justify-items:start}}
`

// Importado dinamicamente só no modo demo; a contratação comercial não recebe
// um atalho de laboratório nem usa a identidade fictícia para chamar a API real.
export default function DemoPaymentCard() {
  if (!isLocalDemoAvailable()) return null
  return <Card aria-labelledby="demo-payment-card-title">
    <div><Eyebrow><CreditCard size={14} style={{ verticalAlign: '-2px', marginRight: 7 }} />Mercado Pago · demonstração</Eyebrow>
      <h2 id="demo-payment-card-title">Teste o pagamento do seu plano</h2>
      <p>Gere um checkout de teste e acompanhe o resultado. Renovação manual, sem alterar o plano da sua loja.</p>
    </div>
    <div className="actions"><div className="price">R$ 13,99 <small>/mês</small></div>
      <Button as={Link} to="/painel/pagamentos-demo" $variant="dark">Testar pagamento <ArrowUpRight size={16} /></Button>
    </div>
  </Card>
}
