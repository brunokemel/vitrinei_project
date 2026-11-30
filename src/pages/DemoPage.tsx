import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowRight, Check, Minus, MessageCircle, Package, Plus, ShoppingBag, X } from 'lucide-react'
import { useApp } from '../contexts/AppContext'
import { buildWhatsAppMessage } from '../features/storefront/whatsapp'
import { formatPrice } from '../features/products/data'
import type { ProductRecord } from '../types'
import { Button, Eyebrow } from '../components/ui/Primitives'

const demoSlug = 'demonstracao-casa-amora'
const demoStore = { name: 'Casa Amora' }
const products: Array<ProductRecord & { categoryLabel: string; image: string }> = [
  { id:'demo-colar',name:'Colar Aurora',slug:'colar-aurora',description:'Prata 925 · feito à mão',priceCents:14900,categoryId:null,imagePath:null,availabilityStatus:'available',isFeatured:true,isActive:true,displayOrder:0,categoryLabel:'Acessórios',image:'/images/demo/produtos/colar-aurora.webp' },
  { id:'demo-vaso',name:'Vaso Areia',slug:'vaso-areia',description:'Cerâmica artesanal · 18 cm',priceCents:12800,categoryId:null,imagePath:null,availabilityStatus:'available',isFeatured:false,isActive:true,displayOrder:1,categoryLabel:'Casa & decoração',image:'/images/demo/produtos/vaso-areia.webp' },
  { id:'demo-bolsa',name:'Bolsa Serena',slug:'bolsa-serena',description:'Couro legítimo · caramelo',priceCents:28900,promotionalPriceCents:24900,categoryId:null,imagePath:null,availabilityStatus:'available',isFeatured:false,isActive:true,displayOrder:2,categoryLabel:'Bolsas',image:'/images/demo/produtos/bolsa-serena.webp' },
  { id:'demo-vela',name:'Vela Bosque',slug:'vela-bosque',description:'Cera vegetal · aroma amadeirado',priceCents:7900,categoryId:null,imagePath:null,availabilityStatus:'available',isFeatured:false,isActive:true,displayOrder:3,categoryLabel:'Bem-estar',image:'/images/demo/produtos/vela-bosque.webp' },
  { id:'demo-camisa',name:'Camisa Linho',slug:'camisa-linho',description:'Linho natural · edição limitada',priceCents:21900,categoryId:null,imagePath:null,availabilityStatus:'available',isFeatured:false,isActive:true,displayOrder:4,categoryLabel:'Moda',image:'/images/demo/produtos/camisa-linho.webp' },
  { id:'demo-cafe',name:'Café da Serra',slug:'cafe-da-serra',description:'Grãos especiais · 250 g',priceCents:4200,categoryId:null,imagePath:null,availabilityStatus:'available',isFeatured:false,isActive:true,displayOrder:5,categoryLabel:'Sabores',image:'/images/demo/produtos/cafe-da-serra.webp' },
  { id:'demo-brinco',name:'Brinco Orvalho',slug:'brinco-orvalho',description:'Banho de ouro 18k · antialérgico',priceCents:9800,categoryId:null,imagePath:null,availabilityStatus:'available',isFeatured:false,isActive:true,displayOrder:6,categoryLabel:'Acessórios',image:'/images/demo/produtos/brinco-orvalho.webp' },
  { id:'demo-caderno',name:'Caderno Botânico',slug:'caderno-botanico',description:'Capa artesanal · papel pólen',priceCents:5600,categoryId:null,imagePath:null,availabilityStatus:'available',isFeatured:false,isActive:true,displayOrder:7,categoryLabel:'Papelaria',image:'/images/demo/produtos/caderno-botanico.webp' },
]
const pageStyle = { background:'#fbfaf8',color:'#26231f',minHeight:'calc(100vh - 100px)' } as const
const shellStyle = { maxWidth:1180,margin:'0 auto',padding:'48px 24px' } as const
const buttonStyle = { border:'1px solid #e3ded5',background:'transparent',borderRadius:999,padding:'9px 14px',fontSize:12,cursor:'pointer' } as const

export function DemoPage(){
  const {cart,addToCart,changeQuantity,clearStoreCart}=useApp()
  const [category,setCategory]=useState('Tudo')
  const [cartOpen,setCartOpen]=useState(false)
  const [showPreview,setShowPreview]=useState(false)
  const [countChange,setCountChange]=useState<'increase'|'decrease'|null>(null)
  const [addedProduct,setAddedProduct]=useState<string|null>(null)
  const cartTrigger=useRef<HTMLButtonElement>(null)
  const closeButton=useRef<HTMLButtonElement>(null)
  const dialogWasOpen=useRef(false)
  const categories=['Tudo',...new Set(products.map(product=>product.categoryLabel))]
  const visible=useMemo(()=>category==='Tudo'?products:products.filter(product=>product.categoryLabel===category),[category])
  const demoCart=cart.filter(line=>line.storeSlug===demoSlug)
  const itemCount=demoCart.reduce((sum,line)=>sum+line.quantity,0)
  const total=demoCart.reduce((sum,line)=>sum+(line.product.promotionalPriceCents??line.product.priceCents)*line.quantity,0)
  const message=buildWhatsAppMessage(demoStore,demoCart)
  const previousCount=useRef(itemCount)
  const addedTimeout=useRef<number|undefined>(undefined)
  useEffect(()=>{
    clearStoreCart(demoSlug)
    return()=>clearStoreCart(demoSlug)
  },[clearStoreCart])
  useEffect(()=>{
    const previous=previousCount.current
    if(previous===itemCount)return
    setCountChange(itemCount<previous?'decrease':'increase')
    previousCount.current=itemCount
    const timeout=window.setTimeout(()=>setCountChange(null),420)
    return()=>window.clearTimeout(timeout)
  },[itemCount])
  useEffect(()=>{
    if(!cartOpen){if(dialogWasOpen.current)cartTrigger.current?.focus();dialogWasOpen.current=false;return}
    dialogWasOpen.current=true
    closeButton.current?.focus()
    const onKeyDown=(event:KeyboardEvent)=>{
      if(event.key==='Escape'){setCartOpen(false);return}
      if(event.key!=='Tab')return
      const dialog=document.querySelector<HTMLElement>('[data-demo-cart-dialog]')
      const focusable=dialog?.querySelectorAll<HTMLElement>('button:not(:disabled), [href], input:not(:disabled), [tabindex]:not([tabindex="-1"])')
      if(!focusable?.length)return
      const first=focusable[0],last=focusable[focusable.length-1]
      if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus()}
      else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus()}
    }
    document.addEventListener('keydown',onKeyDown)
    return()=>document.removeEventListener('keydown',onKeyDown)
  },[cartOpen])
  return <main style={pageStyle}>
    <section aria-labelledby="demo-title" style={{...shellStyle,paddingTop:52,paddingBottom:28}}><Eyebrow>Experimente você mesma</Eyebrow><h1 id="demo-title" style={{font:'400 clamp(38px,6vw,66px)/1 Georgia,serif',letterSpacing:'-.04em',margin:'14px 0'}}>Uma vitrine que vira conversa.</h1><p style={{maxWidth:700,color:'#79746d',fontSize:14,lineHeight:1.7}}>Escolha produtos, monte uma sacola e veja como o pedido fica organizado para o WhatsApp. Demonstração interativa: nada será enviado nem registrado.</p><ol aria-label="Etapas da demonstração" style={{display:'flex',flexWrap:'wrap',alignItems:'center',gap:9,marginTop:22,padding:0,listStyle:'none',fontSize:11,color:'#59544d'}}><li><b>1.</b> Escolha</li><li aria-hidden="true"><ArrowRight size={13}/></li><li><b>2.</b> Confira a sacola</li><li aria-hidden="true"><ArrowRight size={13}/></li><li><b>3.</b> Veja a mensagem</li></ol></section>
    <div className="demo-store-bar" style={{background:'#f0ece4',borderBlock:'1px solid #e5ded2'}}><div style={{...shellStyle,paddingTop:13,paddingBottom:13,display:'flex',justifyContent:'space-between',alignItems:'center',gap:12}}><div className="demo-store-profile" style={{display:'flex',alignItems:'center',gap:10,minWidth:0}}><span aria-hidden="true" style={{width:36,height:36,minWidth:36,minHeight:36,flex:'0 0 36px',aspectRatio:'1',boxSizing:'border-box',borderRadius:'50%',display:'grid',placeItems:'center',background:'#702f38',color:'#fff',fontFamily:'Georgia,serif'}}>A</span><span className="demo-store-copy" style={{minWidth:0}}><strong style={{display:'block',fontFamily:'Georgia,serif'}}>Casa Amora</strong><small style={{color:'#827a6f'}}>Pequenos achados, feitos com cuidado</small></span></div><Button ref={cartTrigger} type="button" aria-haspopup="dialog" aria-label={`Abrir sacola${itemCount>0?`, ${itemCount} itens`:''}`} $variant="outline" onClick={()=>{setCartOpen(true);setShowPreview(false)}} style={{flexShrink:0}}><ShoppingBag aria-hidden="true" size={15}/> Sacola{itemCount>0&&<span key={itemCount} className="demo-cart-count" data-change={countChange||undefined} aria-live="polite" aria-hidden="true">{itemCount}</span>}</Button></div></div>
    <section aria-labelledby="products-title" style={{...shellStyle,paddingTop:28,paddingBottom:68}}><h2 id="products-title" style={{font:'32px Georgia,serif',margin:'0 0 16px'}}>Produtos da Casa Amora</h2><div role="group" aria-label="Filtrar produtos por categoria" style={{display:'flex',gap:8,overflowX:'auto',paddingBottom:22}}>{categories.map(item=><button type="button" key={item} aria-pressed={category===item} onClick={()=>setCategory(item)} style={{...buttonStyle,background:category===item?'#272420':'transparent',color:category===item?'#fff':'#6f6961',borderColor:category===item?'#272420':'#e3ded5',whiteSpace:'nowrap'}}>{item}</button>)}</div><div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(210px,1fr))',gap:'30px 18px'}}>{visible.map(product=><article key={product.id} aria-labelledby={`product-${product.id}`}><div style={{position:'relative',aspectRatio:'.88',overflow:'hidden',borderRadius:13,background:'linear-gradient(145deg,#eee7dc,#d9c8ae)',display:'grid',placeItems:'center',color:'#8b765b'}}><Package aria-hidden="true" size={34}/><img src={product.image} alt={product.name} onError={event=>{event.currentTarget.style.display='none'}} style={{position:'absolute',inset:0,width:'100%',height:'100%',objectFit:'cover'}}/><button type="button" aria-label={`Adicionar ${product.name} à sacola`} onClick={()=>{addToCart(product,demoSlug);setAddedProduct(product.name);window.clearTimeout(addedTimeout.current);addedTimeout.current=window.setTimeout(()=>setAddedProduct(null),2200)}} style={{position:'absolute',right:10,bottom:10,width:40,height:40,border:0,borderRadius:'50%',background:'#fff',color:'#702f38',display:'grid',placeItems:'center',cursor:'pointer'}}><Plus aria-hidden="true" size={19}/></button></div><small style={{display:'block',marginTop:12,color:'#8b765b',letterSpacing:'.1em',textTransform:'uppercase'}}>{product.categoryLabel}</small><h3 id={`product-${product.id}`} style={{font:'18px Georgia,serif',margin:'5px 0'}}>{product.name}</h3><p style={{fontSize:11,color:'#817b73',margin:'0 0 8px'}}>{product.description}</p><strong style={{fontSize:12}}>{formatPrice(product.promotionalPriceCents??product.priceCents)}</strong>{product.promotionalPriceCents&&<><del style={{fontSize:10,color:'#918a81',marginLeft:8}}>{formatPrice(product.priceCents)}</del><span style={{position:'absolute',clip:'rect(0 0 0 0)',clipPath:'inset(50%)',width:1,height:1,overflow:'hidden'}}>Preço original</span></>}</article>)}</div>{addedProduct&&<div className="demo-added-feedback" role="status" aria-live="polite"><Check aria-hidden="true" size={16}/><span><strong>{addedProduct}</strong> adicionado à sacola</span></div>}</section>
    <section style={{background:'#272420',color:'#fff',padding:'50px 24px'}}><div style={{maxWidth:970,margin:'auto'}}><Eyebrow style={{color:'#dfc69d'}}>Do catálogo para o WhatsApp</Eyebrow><h2 style={{font:'400 clamp(30px,4vw,43px) Georgia,serif',margin:'12px 0 24px'}}>Um caminho simples para fazer o pedido.</h2><div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(210px,1fr))',gap:12}}>{[['1','O cliente escolhe','Explora a vitrine e adiciona produtos à sacola.'],['2','Confere a sacola','Quantidades e valores ficam organizados.'],['3','A mensagem fica pronta','O WhatsApp abre com os itens para revisar e enviar.']].map(([num,title,desc])=><div key={num} style={{border:'1px solid #ffffff24',borderRadius:14,padding:17}}><b style={{color:'#e2caa6'}}>{num} · {title}</b><p style={{fontSize:11,lineHeight:1.6,color:'#c8c2b9',marginBottom:0}}>{desc}</p></div>)}</div></div></section>
    {cartOpen&&<div onClick={()=>setCartOpen(false)} style={{position:'fixed',inset:0,zIndex:50,background:'#17151275',display:'flex',justifyContent:'flex-end'}}><aside data-demo-cart-dialog role="dialog" aria-modal="true" aria-labelledby="demo-cart-title" onClick={event=>event.stopPropagation()} style={{height:'100%',width:'min(460px,100%)',background:'#fbfaf8',padding:24,display:'flex',flexDirection:'column',overflowY:'auto',boxShadow:'-15px 0 55px #0002'}}><header style={{display:'flex',justifyContent:'space-between',alignItems:'center',borderBottom:'1px solid #e8e3da',paddingBottom:16}}><h2 id="demo-cart-title" style={{font:'25px Georgia,serif',margin:0}}>Sua sacola</h2><button ref={closeButton} type="button" aria-label="Fechar sacola" onClick={()=>setCartOpen(false)} style={{width:36,height:36,border:'1px solid #e5dfd6',borderRadius:'50%',background:'#fff',display:'grid',placeItems:'center'}}><X aria-hidden="true" size={18}/></button></header>{demoCart.length===0?<div role="status" style={{textAlign:'center',padding:45,color:'#777'}}><ShoppingBag aria-hidden="true" size={28}/><p>Sua sacola está vazia.</p></div>:<><div aria-label="Itens na sacola" style={{display:'grid',gap:14,padding:'18px 0'}}>{demoCart.map(line=><div key={line.product.id} style={{display:'grid',gridTemplateColumns:'1fr auto',gap:5,borderBottom:'1px solid #eee9e1',paddingBottom:13}}><strong style={{font:'16px Georgia,serif'}}>{line.product.name}</strong><small>{formatPrice(line.product.promotionalPriceCents??line.product.priceCents)} cada</small><div style={{gridColumn:2,gridRow:'1 / 3',display:'flex',alignItems:'center',gap:8}}><button type="button" aria-label={`Diminuir quantidade de ${line.product.name}`} onClick={()=>changeQuantity(line.product.id,-1,demoSlug)} style={buttonStyle}><Minus aria-hidden="true" size={13}/></button><span aria-live="polite">{line.quantity}</span><button type="button" aria-label={`Aumentar quantidade de ${line.product.name}`} onClick={()=>changeQuantity(line.product.id,1,demoSlug)} style={buttonStyle}><Plus aria-hidden="true" size={13}/></button></div></div>)}</div><div aria-live="polite" style={{marginTop:'auto',borderTop:'1px solid #e7e1d8',paddingTop:16,display:'flex',justifyContent:'space-between',fontSize:13,fontWeight:700}}><span>Total do pedido</span><span>{formatPrice(total)}</span></div><Button type="button" $variant="dark" onClick={()=>setShowPreview(true)} style={{width:'100%',marginTop:15}}>{showPreview?'Prévia atualizada':'Ver mensagem no WhatsApp'} <MessageCircle aria-hidden="true" size={16}/></Button>{showPreview&&<div aria-live="polite" style={{marginTop:16,borderRadius:15,background:'#e9e5dc',padding:15}}><strong style={{fontSize:11,display:'flex',gap:8,alignItems:'center',marginBottom:10}}><MessageCircle aria-hidden="true" size={16} color="#28765d"/> Prévia da conversa · Casa Amora</strong><div style={{whiteSpace:'pre-wrap',background:'#fff',borderRadius:'4px 14px 14px 14px',padding:13,fontSize:11,lineHeight:1.55,color:'#3d3934'}}>{message}</div><p style={{fontSize:10,color:'#59544d',lineHeight:1.5}}><Check aria-hidden="true" size={12} style={{verticalAlign:'-2px',marginRight:4}}/>Na loja real essa mensagem abre no WhatsApp. Aqui nada foi enviado.</p></div>}</>}</aside></div>}
  </main>
}
