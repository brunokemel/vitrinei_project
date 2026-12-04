import { Link } from 'react-router-dom'
import { Eye } from 'lucide-react'
import { useApp } from '../../contexts/AppContext'
import { Button } from '../../components/ui/Primitives'
import type { StoreRecord } from '../../types'

// Link interno mantém produtos/slug/imagens na memória da demo. A vitrine real
// preserva o comportamento de abrir outra aba para o proprietário.
export function StoreLink({ store }: { store: StoreRecord }) {
  const { localDemo } = useApp()
  if (localDemo) return <Button as={Link} to={`/loja/${store.slug}`} $variant="outline"><Eye size={16} /> Ver vitrine</Button>
  return <Button as="a" href={`/loja/${store.slug}`} target="_blank" rel="noreferrer" $variant="outline"><Eye size={16} /> Ver vitrine</Button>
}
