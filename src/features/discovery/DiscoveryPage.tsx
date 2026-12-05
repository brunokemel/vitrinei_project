import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import styled from 'styled-components'
import { ArrowUpRight, Package, Search, Star, Store, MapPin } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { Eyebrow, Input } from '../../components/ui/Primitives'
import { ErrorState, SkeletonState } from '../../components/feedback/ApiState'
import { catalogApi } from '../../services/api/catalog'
import { getProductImageUrl } from '../products/images'
import { formatPrice } from '../products/data'
import { businessCategories } from '../storefront/presets'
import { stateName } from '../storefront/regions'

const Page=styled.main`min-height:calc(100vh - 78px);background:#fbfaf8;color:#24221f;padding:58px 24px 90px`
const Inner=styled.div`width:min(1160px,100%);margin:auto`
const Intro=styled.div`max-width:740px;margin:0 auto 46px;text-align:center;h1{font:400 clamp(42px,7vw,74px)/.98 Georgia,serif;letter-spacing:-.055em;margin:14px 0 16px}p{color:#77736e;font-size:14px;line-height:1.7;margin:0}`
const SearchBox=styled.label`display:flex;align-items:center;gap:12px;width:min(620px,100%);margin:28px auto 0;padding:0 17px;border:1px solid #e5e1db;border-radius:999px;background:#fff;color:#8a837a;box-shadow:0 8px 25px #28241d08;input{border:0;box-shadow:none;background:transparent}`
const Filters=styled.div`display:flex;justify-content:center;align-items:center;gap:10px;margin:14px auto 0;select{border:1px solid #e5e1db;border-radius:999px;padding:10px 14px;background:#fff;color:#514b43;font:inherit;font-size:12px}`
const Section=styled.section`margin-top:42px;h2{font:400 30px Georgia,serif;letter-spacing:-.04em;margin:0 0 20px}.hint{color:#89847d;font-size:12px;line-height:1.6;margin:-9px 0 20px}`
const StoreGrid=styled.div`display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:17px;@media(max-width:820px){grid-template-columns:repeat(2,minmax(0,1fr))}@media(max-width:560px){grid-template-columns:1fr}`
const StoreCard=styled(Link)`display:block;overflow:hidden;color:inherit;text-decoration:none;background:#fff;border:1px solid #ece8e1;border-radius:15px;transition:transform .2s,box-shadow .2s;&:hover{transform:translateY(-3px);box-shadow:0 12px 28px #28241d0d}.cover{height:210px;background:linear-gradient(145deg,#ddd0bd,#f2ede5);display:grid;place-items:center;color:#806c52;overflow:hidden}.cover img{width:100%;height:100%;object-fit:cover}.body{padding:17px}.top{display:flex;justify-content:space-between;align-items:start;gap:10px}h3{font:22px Georgia,serif;margin:0;line-height:1.1}.arrow{color:#907851;flex:none}.description{color:#77736e;font-size:12px;line-height:1.65;margin:10px 0 14px;min-height:39px}.rating{display:flex;gap:4px;align-items:center;color:#927345;font-size:12px}.rating b{color:#403a32;margin-left:5px}.rating small{color:#817b72}.category{display:inline-flex;margin-top:12px;padding:6px 9px;border-radius:99px;background:#f4f1ec;color:#71695e;font-size:10px}`
const ResultGrid=styled.div`display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:13px`
const ResultCard=styled(Link)`display:flex;gap:13px;align-items:center;padding:13px;background:#fff;border:1px solid #ece8e1;border-radius:13px;color:inherit;text-decoration:none;.thumb{width:62px;height:62px;flex:none;display:grid;place-items:center;border-radius:10px;background:#f1eee8;color:#887252;overflow:hidden}.thumb img{width:100%;height:100%;object-fit:cover}strong{display:block;font-size:13px}.meta{font-size:11px;color:#858079;margin-top:5px;line-height:1.5}.price{margin-left:auto;font-size:12px;font-weight:650;white-space:nowrap}`
const CategoryPill=styled(Link)`display:inline-flex;margin:0 8px 8px 0;padding:11px 15px;background:#fff;border:1px solid #e9e4dc;border-radius:999px;color:#5f574b;font-size:12px;text-decoration:none;&:hover{border-color:#b9a27f}`
const Empty=styled.div`padding:28px;border:1px dashed #ded9d0;border-radius:14px;color:#77736e;font-size:13px;line-height:1.7;text-align:center`

function Rating({average,count}:{average:number;count:number}){
  return <div className="rating"><Star size={14} fill={count?'currentColor':'none'}/>{count?<><b>{average.toFixed(1)}</b><small>({count} {count===1?'avaliação':'avaliações'})</small></>:<small>Nova vitrine · sem avaliações</small>}</div>
}

function storeDetails(city?:string|null,stateCode?:string|null,offersDelivery?:boolean|null){
  const place=[city,stateName(stateCode)].filter(Boolean).join(' · ')
  const delivery=offersDelivery===true?'Faz entregas':offersDelivery===false?'Não faz entregas':null
  return [place,delivery].filter(Boolean).join(' · ')
}

export function DiscoveryPage(){
  const [search,setSearch]=useState('')
  const [query,setQuery]=useState('')
  const [delivery,setDelivery]=useState<'all'|'yes'|'no'>('all')
  useEffect(()=>{const timer=window.setTimeout(()=>setQuery(search.trim()),250);return()=>window.clearTimeout(timer)},[search])
  const discovery=useQuery({queryKey:['discovery',query,delivery],queryFn:()=>catalogApi.getDiscovery(query,delivery),enabled:query.length===0||query.length>=2})
  const data=discovery.data
  const shortQuery=query.length===1
  return <Page><Inner><Intro><Eyebrow>Vitrineii · descubra</Eyebrow><h1>Boas escolhas<br/>estão por aqui.</h1><p>Explore lojas independentes, encontre produtos, categorias e busque por cidade ou estado.</p><SearchBox><Search size={18}/><Input aria-label="Buscar lojas, produtos, categorias, cidade ou estado" value={search} onChange={event=>setSearch(event.target.value)} placeholder="Busque loja, produto, categoria, cidade ou estado"/><span style={{fontSize:11,whiteSpace:'nowrap'}}>BUSCAR</span></SearchBox><Filters><label htmlFor="discovery-delivery">Entrega</label><select id="discovery-delivery" value={delivery} onChange={event=>setDelivery(event.target.value as typeof delivery)}><option value="all">Todas as lojas</option><option value="yes">Fazem entregas</option><option value="no">Não fazem entregas</option></select></Filters></Intro>
    {shortQuery&&<Empty>Digite pelo menos duas letras para pesquisar.</Empty>}
    {discovery.isLoading&&<SkeletonState rows={3} label="Encontrando vitrines…"/>}
    {discovery.isError&&<ErrorState error={discovery.error} onRetry={()=>void discovery.refetch()}/>}
    {data&&<>
      <Section><h2>{query?'Lojas encontradas':'Vitrines recomendadas'}</h2><p className="hint">A recomendação considera avaliações e interesse recente: visitas, produtos vistos, adições à sacola e cliques no WhatsApp. Essas interações não comprovam uma compra.</p>{data.stores.length?<StoreGrid>{data.stores.map(store=><StoreCard key={store.id} to={`/loja/${store.slug}`}><div className="cover">{getProductImageUrl(store.coverImagePath)?<img src={getProductImageUrl(store.coverImagePath)!} alt={`Destaque de ${store.name}`}/>:<Store size={30} strokeWidth={1.2}/>}</div><div className="body"><div className="top"><h3>{store.name}</h3><ArrowUpRight className="arrow" size={17}/></div><p className="description">{store.description||'Conheça os produtos e a história desta loja.'}</p><Rating average={store.ratingAverage??0} count={store.ratingCount??0}/><span className="category">{businessCategories.find(item=>item.value===store.businessCategory)?.label??'Loja independente'}</span>{storeDetails(store.city,store.stateCode,store.offersDelivery)&&<div className="meta" style={{marginTop:10}}><MapPin size={12} style={{verticalAlign:'-2px'}}/> {storeDetails(store.city,store.stateCode,store.offersDelivery)}</div>}</div></StoreCard>)}</StoreGrid>:<Empty>{query?'Nenhuma loja encontrada para essa busca.':'Ainda não há vitrines públicas disponíveis.'}</Empty>}</Section>
      {query&&<Section><h2>Produtos</h2>{data.products.length?<ResultGrid>{data.products.map(product=><ResultCard key={`${product.storeSlug}-${product.id}`} to={`/loja/${product.storeSlug}/produto/${product.slug}`}><span className="thumb">{getProductImageUrl(product.imagePath)?<img src={getProductImageUrl(product.imagePath)!} alt=""/>:<Package size={21}/>}</span><span><strong>{product.name}</strong><span className="meta">{product.storeName}{product.categoryName?` · ${product.categoryName}`:''}<br/>{storeDetails(product.city,product.stateCode,product.offersDelivery)}</span></span><span className="price">{formatPrice(product.promotionalPriceCents??product.priceCents)}</span></ResultCard>)}</ResultGrid>:<Empty>Nenhum produto encontrado.</Empty>}</Section>}
      {query&&<Section><h2>Categorias</h2>{data.categories.length?data.categories.map(category=><CategoryPill key={`${category.storeSlug}-${category.id}`} to={`/loja/${category.storeSlug}?categoria=${encodeURIComponent(category.slug)}#pecas`}>{category.name} <span style={{marginLeft:6,color:'#89847d'}}>· {category.storeName}{storeDetails(category.city,category.stateCode,category.offersDelivery)?` · ${storeDetails(category.city,category.stateCode,category.offersDelivery)}`:''}</span></CategoryPill>):<Empty>Nenhuma categoria encontrada.</Empty>}</Section>}
    </>}
  </Inner></Page>
}
