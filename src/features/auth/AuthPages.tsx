import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import styled from 'styled-components'
import { ArrowLeft, ArrowRight, Check, Eye, EyeOff } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { useApp } from '../../contexts/AppContext'
import { catalogApi } from '../../services/api/catalog'
import { ApiError } from '../../services/api/client'
import { requireSupabase } from '../../services/auth/supabase'
import { Button, Eyebrow, FieldLabel, Input } from '../../components/ui/Primitives'

const Wrap=styled.main`min-height:calc(100vh - 78px);display:grid;grid-template-columns:1.05fr .95fr;max-width:1100px;margin:auto;padding:58px 28px;gap:70px;align-items:center;@media(max-width:760px){grid-template-columns:1fr;gap:35px;padding:38px 22px}`
const Copy=styled.div`h1{font-size:clamp(35px,5vw,54px);line-height:1.04;letter-spacing:-2.3px;margin:16px 0}p{color:#77736e;line-height:1.7;font-size:14px;max-width:430px}.benefit{display:flex;gap:10px;align-items:center;margin:13px 0;color:#57534d;font-size:13px}.benefit span{width:21px;height:21px;display:grid;place-items:center;border-radius:50%;background:#e8eee8;color:#4d7357}`
const Card=styled.section`background:#fff;border:1px solid #eeeae4;border-radius:18px;padding:30px;box-shadow:0 10px 35px #28241d08;h2{font-size:23px;letter-spacing:-.7px;margin:0 0 7px}.sub{font-size:13px;color:#807c76;margin:0 0 23px}form{display:grid;gap:16px}.foot{border-top:1px solid #eeece8;margin-top:21px;padding-top:18px;text-align:center;font-size:12px;color:#777}`
const baseSchema=z.object({email:z.string().trim().email('Informe um e-mail válido.')})
type Mode='login'|'signup'|'recover'|'reset'|'pending'
type Values={email:string;password:string;confirmPassword:string;name:string}
const cooldownSeconds=60

function getErrorMessage(error:unknown){
  if(error instanceof ApiError){if(error.status===404)return 'Sua conta ainda não tem loja. Vamos iniciar a configuração.';if(error.status===401)return 'Sua sessão expirou. Entre novamente para continuar.';if(error.status===503)return 'O catálogo está temporariamente indisponível. Tente novamente mais tarde.';if(error.status===403)return 'Sua conta não tem permissão para acessar esta loja.';if(error.status===409)return 'Sua loja já foi criada. Atualize o painel para continuar.';return 'Não foi possível consultar sua loja agora. Tente novamente.'}
  if(error instanceof Error){if(/invalid login credentials/i.test(error.message))return 'E-mail ou senha incorretos.';if(/email not confirmed/i.test(error.message))return 'Confirme seu e-mail antes de entrar. Você pode reenviar a confirmação abaixo.';return error.message}
  return 'Não foi possível concluir. Tente novamente.'
}
async function routeAfterAuth(navigate:(path:string,options?:{replace?:boolean;state?:unknown})=>void, destination?:string){
  try{await catalogApi.getMyStore();navigate(destination||'/painel',{replace:true})}
  catch(error){if(error instanceof ApiError&&error.status===404){navigate('/onboarding',{replace:true});return}throw error}
}

export function AuthCallbackPage(){
  const navigate=useNavigate();const [message,setMessage]=useState('Confirmando seu acesso…');const [failed,setFailed]=useState(false)
  useEffect(()=>{let active=true;const finish=async()=>{try{const url=new URL(window.location.href);if(url.searchParams.has('error')||url.searchParams.has('error_description'))throw new Error('O link é inválido ou expirou. Você pode solicitar uma nova confirmação.');const {data,error}=await requireSupabase().auth.getSession();if(error||!data.session)throw new Error('O link é inválido ou expirou. Você pode solicitar uma nova confirmação.');window.history.replaceState({},document.title,window.location.pathname);if(!active)return;await routeAfterAuth(navigate)}catch(error){window.history.replaceState({},document.title,window.location.pathname);if(!active)return;setFailed(true);setMessage(getErrorMessage(error))}};void finish();return()=>{active=false}},[navigate])
  return <Wrap><Copy><Eyebrow>Confirmação de acesso</Eyebrow><h1>Estamos preparando sua vitrine.</h1><p>Seu link seguro está sendo validado.</p></Copy><Card><h2>{failed?'Link indisponível':'Só um instante'}</h2><p role={failed?'alert':'status'} className="sub">{message}</p>{failed&&<><Button as={Link} to="/cadastro" $variant="dark">Criar nova conta <ArrowRight size={15}/></Button><div className="foot"><Link to="/login">Voltar ao login</Link></div></>}</Card></Wrap>
}

export function AuthPage({mode}:{mode:Mode}){
  const navigate=useNavigate();const location=useLocation();const {signIn,signUp,resendSignup,recoverPassword,updatePassword,passwordRecovery,user}=useApp()
  const [message,setMessage]=useState('');const [success,setSuccess]=useState(false);const [submitting,setSubmitting]=useState(false);const [showPassword,setShowPassword]=useState(false);const [resendSeconds,setResendSeconds]=useState(0);const [resetReady,setResetReady]=useState(mode!=='reset')
  const isSignup=mode==='signup';const isRecover=mode==='recover';const isReset=mode==='reset';const isPending=mode==='pending'
  useEffect(()=>{if(resendSeconds<=0)return;const timer=window.setTimeout(()=>setResendSeconds(seconds=>seconds-1),1000);return()=>window.clearTimeout(timer)},[resendSeconds])
  useEffect(()=>{if(!isReset)return;let active=true;const check=async()=>{try{const {data,error}=await requireSupabase().auth.getSession();if(error||!data.session)throw new Error('Este link de redefinição é inválido ou expirou.');if(active){setResetReady(true);window.history.replaceState({},document.title,window.location.pathname)}}catch{if(active){setResetReady(false);setMessage('O link de redefinição é inválido ou expirou. Solicite outro para continuar.');window.history.replaceState({},document.title,window.location.pathname)}}};void check();return()=>{active=false}},[isReset])
  const schema=useMemo(()=>isPending?baseSchema:isReset?z.object({password:z.string().min(8,'Use ao menos 8 caracteres.'),confirmPassword:z.string()}).refine(values=>values.password===values.confirmPassword,{path:['confirmPassword'],message:'As senhas não coincidem.'}):isRecover?baseSchema:isSignup?baseSchema.extend({name:z.string().trim().min(2,'Informe seu nome.'),password:z.string().min(8,'Use ao menos 8 caracteres.'),confirmPassword:z.string()}).refine(values=>values.password===values.confirmPassword,{path:['confirmPassword'],message:'As senhas não coincidem.'}):baseSchema.extend({password:z.string().min(1,'Informe sua senha.')}),[isPending,isReset,isRecover,isSignup])
  const {register,handleSubmit,formState:{errors},setValue}=useForm<Values>({resolver:zodResolver(schema) as never,defaultValues:{email:(location.state as {email?:string}|null)?.email??user?.email??''}})
  useEffect(()=>{if(user?.email)setValue('email',user.email)},[user?.email,setValue])
  useEffect(()=>{if(isReset&&passwordRecovery)setResetReady(true)},[isReset,passwordRecovery])
  const submit=handleSubmit(async values=>{setMessage('');setSuccess(false);setSubmitting(true);try{
    if(isPending){await resendSignup(values.email);setMessage('Se a conta puder receber confirmação, enviaremos um novo e-mail.');setSuccess(true);setResendSeconds(cooldownSeconds);return}
    if(isSignup){const result=await signUp(values.email,values.password,values.name);if(result.needsEmailConfirmation){navigate('/confirmacao-pendente',{replace:true,state:{email:values.email}});return}await routeAfterAuth(navigate,'/onboarding');return}
    if(isRecover){await recoverPassword(values.email);setMessage('Se este e-mail estiver cadastrado, você receberá um link para redefinir a senha.');setSuccess(true);return}
    if(isReset){if(!resetReady||!passwordRecovery)throw new Error('Abra um link de recuperação válido antes de alterar a senha.');await updatePassword(values.password);await requireSupabase().auth.signOut();setMessage('Senha atualizada. Entre com a nova senha.');setSuccess(true);navigate('/login',{replace:true,state:{notice:'Senha atualizada. Entre com a nova senha.'}});return}
    await signIn(values.email,values.password);const from=(location.state as {from?:string}|null)?.from;await routeAfterAuth(navigate,from)
  }catch(error){setMessage(getErrorMessage(error))}finally{setSubmitting(false)}})
  const notice=(location.state as {notice?:string}|null)?.notice
  return <Wrap><Copy><Eyebrow>{isSignup?'Comece sua loja':isRecover||isReset||isPending?'Acesso à conta':'Bem-vinda de volta'}</Eyebrow><h1>{isSignup?'Sua loja merece uma vitrine bonita.':isRecover?'Vamos recuperar seu acesso.':isReset?'Crie uma nova senha.':isPending?'Confirme seu e-mail para continuar.':'Tudo pronto para vender?'}</h1><p>Organize seus produtos em um só link e compartilhe sua vitrine diretamente com seus clientes.</p>{isSignup&&<><div className="benefit"><span><Check size={13}/></span>Crie sua conta e configure sua loja</div><div className="benefit"><span><Check size={13}/></span>Seu catálogo pronto para compartilhar</div></>}</Copy><Card><h2>{isSignup?'Criar sua conta':isRecover?'Recuperar senha':isReset?'Nova senha':isPending?'Confirmação pendente':'Entrar na Vitrineii'}</h2><p className="sub">{isSignup?'Leva só alguns minutos.':isRecover?'Enviaremos um link para seu e-mail.':isReset?'Escolha uma senha segura.':isPending?'Enviamos uma mensagem para confirmar seu endereço.':'Acesse sua área de vendas.'}</p>{notice&&<p role="status" style={{color:'#4e7658',fontSize:13}}>{notice}</p>}{message&&<p role={success?'status':'alert'} style={{color:success?'#4e7658':'#a74335',fontSize:13}}>{message}</p>}
  <form onSubmit={submit}>{(!isReset)&&<FieldLabel>E-mail<Input type="email" autoComplete="email" readOnly={isPending&&Boolean((location.state as {email?:string}|null)?.email)} {...register('email')} placeholder="voce@email.com"/>{errors.email&&<small style={{color:'#a74335'}}>{errors.email.message}</small>}</FieldLabel>}
  {!isRecover&&!isPending&&<><FieldLabel>{isReset?'Nova senha':'Senha'}<span style={{position:'relative'}}><Input type={showPassword?'text':'password'} autoComplete={isSignup||isReset?'new-password':'current-password'} {...register('password')} placeholder={isReset?'Pelo menos 8 caracteres':isSignup?'Pelo menos 8 caracteres':'Sua senha'} style={{paddingRight:46}}/><button type="button" aria-label={showPassword?'Ocultar senha':'Mostrar senha'} onClick={()=>setShowPassword(!showPassword)} style={{position:'absolute',right:12,top:12,border:0,background:'transparent',color:'#777'}}>{showPassword?<EyeOff size={18}/>:<Eye size={18}/>}</button></span>{errors.password&&<small style={{color:'#a74335'}}>{errors.password.message}</small>}</FieldLabel>{(isSignup||isReset)&&<FieldLabel>Confirmar senha<Input type={showPassword?'text':'password'} autoComplete="new-password" {...register('confirmPassword')} placeholder="Digite a senha novamente"/>{errors.confirmPassword&&<small style={{color:'#a74335'}}>{errors.confirmPassword.message}</small>}</FieldLabel>}</>}
  {!isSignup&&!isRecover&&!isReset&&!isPending&&<div style={{textAlign:'right',fontSize:12,color:'#777',marginTop:-7}}><Link to="/recuperar-senha">Esqueci minha senha</Link></div>}
  {isReset&&!resetReady&&<Button as={Link} to="/recuperar-senha" $variant="outline">Solicitar outro link</Button>}
  {(!isReset||resetReady&&passwordRecovery)&&<Button $variant="dark" type="submit" disabled={submitting||isReset&&(!resetReady||!passwordRecovery)||isPending&&resendSeconds>0} style={{width:'100%',marginTop:5}}>{submitting?'Aguarde…':isSignup?'Criar conta':isRecover?'Enviar link':isReset?'Salvar nova senha':isPending?resendSeconds>0?`Reenviar em ${resendSeconds}s`:'Reenviar confirmação':'Entrar'} <ArrowRight size={15}/></Button>}</form>
  {isPending&&<div className="foot"><Link to="/login">Voltar ao login</Link></div>}{isReset&&!resetReady&&<div className="foot"><Link to="/login">Voltar ao login</Link></div>}{!isRecover&&!isReset&&!isPending&&<div className="foot">{isSignup?'Já tem uma conta? ':'Ainda não tem conta? '}<Link to={isSignup?'/login':'/cadastro'} style={{fontWeight:650,color:'#332f29'}}>{isSignup?'Entrar':'Criar conta'}</Link></div>}<Link to="/" style={{display:'flex',alignItems:'center',justifyContent:'center',gap:6,marginTop:16,fontSize:12,color:'#777'}}><ArrowLeft size={13}/> Voltar ao início</Link></Card></Wrap>
}
