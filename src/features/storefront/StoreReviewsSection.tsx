import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import styled from 'styled-components'
import { Star } from 'lucide-react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Button, Eyebrow } from '../../components/ui/Primitives'
import { useApp } from '../../contexts/AppContext'
import { catalogApi } from '../../services/api/catalog'
import { ApiError } from '../../services/api/client'

const Section=styled.section`max-width:1180px;margin:0 auto;padding:76px 28px 82px;color:#24221f;.head{display:flex;justify-content:space-between;gap:20px;align-items:end;margin-bottom:30px}h2{font:400 clamp(34px,5vw,52px)/1 Georgia,serif;letter-spacing:-.05em;margin:10px 0}.note{font-size:11px;color:#817b72;line-height:1.6}.summary{font:26px Georgia,serif;white-space:nowrap}.stars{display:flex;gap:4px;color:#9b7846}.layout{display:grid;grid-template-columns:minmax(260px,.8fr) 1.2fr;gap:45px}.form{display:grid;gap:12px;align-content:start;padding:22px;background:#f6f3ed;border:1px solid #ebe6dc;border-radius:14px}textarea{width:100%;min-height:110px;resize:vertical;border:1px solid #e5e1db;border-radius:12px;padding:13px 15px;background:#fff;color:#24221f;font:inherit}.reviews{display:grid;gap:12px;align-content:start}.review{background:#fff;border:1px solid #ece9e4;border-radius:13px;padding:18px}.review p{margin:12px 0 0;color:#5f5b55;font-size:13px;line-height:1.7;white-space:pre-wrap}.review small{display:block;margin-top:12px;color:#8b867e;font-size:11px}.empty{padding:24px;border:1px dashed #ded9d0;border-radius:13px;color:#77736e;font-size:13px;line-height:1.7}.stars button{border:0;background:transparent;padding:1px;color:#9b7846;cursor:pointer}.stars button:disabled{cursor:default}.signin{color:#705737;font-size:13px;line-height:1.7} @media(max-width:720px){padding:52px 22px;.head{align-items:start;flex-direction:column}.layout{grid-template-columns:1fr;gap:25px}}`

export function StoreReviewsSection({slug}:{slug:string}){
  const {user}=useApp()
  const queryClient=useQueryClient()
  const reviews=useQuery({queryKey:['public-reviews',slug],queryFn:()=>catalogApi.getPublicStoreReviews(slug,{limit:10,offset:0})})
  const ownReview=useQuery({queryKey:['my-review',slug],queryFn:()=>catalogApi.getMyStoreReview(slug),enabled:Boolean(user)})
  const [rating,setRating]=useState(5)
  const [comment,setComment]=useState('')
  const [message,setMessage]=useState('')
  const mutation=useMutation({mutationFn:()=>catalogApi.saveStoreReview(slug,{rating,comment}),onSuccess:async()=>{setMessage('Sua avaliação foi publicada. Ela não é uma confirmação de compra.');await Promise.all([queryClient.invalidateQueries({queryKey:['public-reviews',slug]}),queryClient.invalidateQueries({queryKey:['my-review',slug]}),queryClient.invalidateQueries({queryKey:['public-store',slug]}),queryClient.invalidateQueries({queryKey:['discovery']})])}})

  useEffect(()=>{if(ownReview.data){setRating(ownReview.data.rating);setComment(ownReview.data.comment??'')}},[ownReview.data])
  const save=(event:FormEvent<HTMLFormElement>)=>{event.preventDefault();setMessage('');mutation.mutate()}
  const mutationMessage=mutation.isError&&mutation.error instanceof ApiError&&mutation.error.code==='STORE_OWNER_CANNOT_REVIEW'
    ?'O responsável não pode avaliar a própria loja.'
    :'Não foi possível publicar agora. Tente novamente.'
  const average=reviews.data?.summary.averageRating??0
  const count=reviews.data?.summary.reviewCount??0

  return <Section id="avaliacoes"><div className="head"><div><Eyebrow>Opiniões de clientes</Eyebrow><h2>A experiência na loja.</h2><div className="note">Avaliações vinculadas a contas com e-mail confirmado. A compra não é verificada pela Vitrineii.</div></div><div className="summary"><span className="stars" aria-label={`${average.toFixed(1)} de 5 estrelas`}>{[1,2,3,4,5].map(star=><Star key={star} size={17} fill={star<=Math.round(average)?'currentColor':'none'}/>)}</span><div style={{fontSize:12,color:'#777',textAlign:'right',marginTop:7}}>{count?`${average.toFixed(1)} · ${count} ${count===1?'avaliação':'avaliações'}`:'Ainda sem avaliações'}</div></div></div>
    <div className="layout"><div>
      {user?<form className="form" onSubmit={save}><strong>{ownReview.data?'Atualize sua avaliação':'Avalie esta loja'}</strong><div className="stars" role="radiogroup" aria-label="Nota da loja">{[1,2,3,4,5].map(value=><button type="button" key={value} role="radio" aria-checked={rating===value} aria-label={`${value} ${value===1?'estrela':'estrelas'}`} onClick={()=>setRating(value)}><Star size={24} fill={value<=rating?'currentColor':'none'}/></button>)}</div><label style={{display:'grid',gap:8,fontSize:12,fontWeight:600}}>Comentário (opcional)<textarea maxLength={1200} value={comment} onChange={event=>setComment(event.target.value)} placeholder="Conte como foi sua experiência com a loja."/></label><small style={{color:'#888',fontSize:11}}>{comment.length}/1200 caracteres · sua avaliação ficará pública.</small>{(message||mutation.isError)&&<p role={mutation.isError?'alert':'status'} style={{margin:0,color:mutation.isError?'#a74335':'#4e7658',fontSize:12,lineHeight:1.6}}>{mutation.isError?mutationMessage:message}</p>}<Button type="submit" $variant="dark" disabled={mutation.isPending||ownReview.isLoading}>{mutation.isPending?'Publicando…':ownReview.data?'Atualizar avaliação':'Publicar avaliação'}</Button></form>:<div className="empty"><strong>Quer avaliar esta loja?</strong><p>Entre com seu e-mail para publicar uma nota e, se quiser, um comentário.</p><Link className="signin" to="/cliente/entrar" onClick={()=>localStorage.setItem('vitrineii:review-return',window.location.pathname)}>Entrar com e-mail</Link></div>}
    </div><div className="reviews">{reviews.isLoading?<div className="empty" role="status">Carregando avaliações…</div>:reviews.isError?<div className="empty" role="alert">Não foi possível carregar as avaliações agora.</div>:reviews.data?.items.length?reviews.data.items.map((item,index)=><article className="review" key={`${item.createdAt}-${index}`}><div className="stars" aria-label={`${item.rating} de 5 estrelas`}>{[1,2,3,4,5].map(star=><Star key={star} size={14} fill={star<=item.rating?'currentColor':'none'}/>)}</div>{item.comment&&<p>{item.comment}</p>}<small>Cliente · {new Date(item.updatedAt).toLocaleDateString('pt-BR')}</small></article>):<div className="empty">Esta vitrine ainda não recebeu avaliações. Seja a primeira pessoa a compartilhar sua experiência.</div>}</div></div>
  </Section>
}
