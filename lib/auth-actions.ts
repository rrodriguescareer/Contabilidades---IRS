'use server';
import { redirect } from 'next/navigation';
import {signInError} from './auth-errors';
import { baseDeDados, siteUrl } from './base-de-dados';
import { IS_MANAGEMENT } from './app';
import { acceptedLegal,LEGAL_VERSION } from './legal';
import { identity } from './auth';
import { validEmail } from './validation';
import {senhaComprometida,AVISO_SENHA_COMPROMETIDA} from './password-leak';
import {erroDaPalavraPasse} from './palavra-passe';
const text = (form: FormData, name: string) => String(form.get(name) || '').trim();
function error(message: string, path='/entrar'): never { redirect(`${path}?erro=${encodeURIComponent(message)}`); }
export async function signIn(form:FormData){
 const email=text(form,'email').toLowerCase(),password=String(form.get('password')||'');
 if(!email||!password)error('Preencha o email e a palavra-passe.');
 const client=await baseDeDados();
 const started=performance.now();
 const {data:auth,error:failure}=await client.auth.signInWithPassword({email,password});
 console.info(JSON.stringify({event:'rr_login_timing',stage:'password',ms:Math.round(performance.now()-started)}));
 if(failure||!auth.user)error(signInError(failure?.code));
 // Prova numa contestação: quem entrou, quando, de que IP e de que browser.
 {const {registar}=await import('./atividade');await registar(auth.user.id,'login');}
 // The protected destination verifies database permissions once using session().
 // Avoid a duplicate context lookup before and after this redirect.
 // Volta ao que o visitante tentou abrir, desde que seja um caminho desta
 // aplicação: '//exemplo.pt' sairia daqui para fora.
 const pedido=text(form,'destino');
 const interno=/^\/(?![\/\\])[^\\\s]*$/.test(pedido)?pedido:'';
 const {cookies}=await import('next/headers');const frasco=await cookies();
 // Marca a entrada para a transição de boas-vindas. Vive 30 segundos e não
 // leva nada de pessoal: é só um sinal para o ecrã seguinte.
 frasco.set('rr_chegada','1',{maxAge:30,path:'/',sameSite:'lax',httpOnly:false,secure:process.env.NODE_ENV==='production'});
 // Com o segundo fator ativo, primeiro o código; sem ele, a pergunta «quer ativar?».
 const {depoisDeEntrar}=await import('./depois-de-entrar');
 redirect(await depoisDeEntrar(client,frasco.get('rr_invite')?'/convites/aceitar':(interno||'/app')));
}
export async function signUp(form: FormData) {
  if (IS_MANAGEMENT) error('O registo de profissionais é feito pela administração.');
  if(process.env.AUTH_EMAIL_BRANDING_READY!=='true')error('O registo está temporariamente indisponível. Contacte o contabilista.','/registar');
  if(!acceptedLegal(form))error('Tem de aceitar os Termos e Condições e a Política de Privacidade.','/registar');
  const email=text(form,'email'),password=String(form.get('password')||'');
  if(!validEmail(email))error('Indique um email válido.','/registar');
  {const fraca=erroDaPalavraPasse(password,String(form.get('confirmation')??password));if(fraca)error(fraca,'/registar');}
  if(await senhaComprometida(password))error(AVISO_SENHA_COMPROMETIDA,'/registar');
  const origin=siteUrl();if(!origin)error('O registo está temporariamente indisponível. Contacte o profissional.','/registar');

  /* O registo não diz se o email já existe — protege contra enumeração de
     contas. O efeito é que o registo repetido parece correr bem e o email de
     confirmação nunca chega, e a pessoa fica à espera. Preferimos dizê-lo:
     numa plataforma onde o utilizador é cliente identificado de um gabinete,
     o silêncio custa mais do que o que protege. */
  const {adminClient}=await import('./admin-client');
  try{
   const {data:existente}=await adminClient().rpc('email_ja_registado',{endereco:email});
   if(existente===true)error('Já existe uma conta com este email. Entre, ou recupere a palavra-passe.','/registar');
  }catch{/* sem chave de serviço, segue — mais vale registar do que travar */}

  const client=await baseDeDados();
  const {data:registo,error:failure}=await client.auth.signUp({email,password,options:{emailRedirectTo:`${origin}/auth/callback?next=/app`,data:{terms_accepted:true,terms_version:LEGAL_VERSION,privacy_version:LEGAL_VERSION}}});
  if(!failure&&registo?.user?.id){const {registarComoSistema}=await import('./atividade');await registarComoSistema('registo',`Registo com ${email}; Termos e Política aceites (versão ${LEGAL_VERSION})`,{user:registo.user.id},true);}
  if (failure){
   console.error(JSON.stringify({event:'rr_registo_falhou',codigo:failure.code,erro:failure.message}));
   // O servidor pode ter uma regra de palavra-passe mais exigente
   // do que a nossa, diz-se isso em vez de um erro genérico.
   if(failure.code==='weak_password')error('O servidor de autenticação recusou esta palavra-passe por ser fraca. Escolha outra.','/registar');
   error('Não foi possível concluir o registo. Verifique os dados ou tente recuperar o acesso.','/registar');
  }
  redirect('/entrar?mensagem=Confirme%20o%20email%20para%20continuar.%20Depois%20poderá%20preencher%20os%20seus%20dados%20e%20preparar%20o%20IRS.');
}
export async function signOut() { const client=await baseDeDados();await client.auth.signOut({ scope: 'local' });redirect('/entrar'); }
export async function recover(form: FormData) {
  if(process.env.AUTH_EMAIL_BRANDING_READY!=='true')error('A recuperação por email está temporariamente indisponível. Contacte o contabilista.','/recuperar');
  const origin=siteUrl();if (!origin) error('Falta configurar o endereço público da aplicação.','/recuperar');
  const client=await baseDeDados();
  await client.auth.resetPasswordForEmail(text(form,'email'),{redirectTo:`${origin}/auth/callback?next=/nova-password`});
  redirect('/entrar?mensagem=Se%20existir%20uma%20conta%20associada,%20receberá%20instruções%20para%20recuperar%20o%20acesso.');
}
export async function changePassword(form: FormData) {
  const password=String(form.get('password')||'');{const fraca=erroDaPalavraPasse(password,String(form.get('confirmation')??password));if(fraca)error(fraca,'/nova-password');}
  if(await senhaComprometida(password))error(AVISO_SENHA_COMPROMETIDA,'/nova-password');
  const client=await baseDeDados();const {data:{user}}=await client.auth.getUser();if(!user)error('Abra uma ligação de recuperação válida.');
  const {error: failure}=await client.auth.updateUser({password});
  // Com dois fatores ativos, a recuperação por email também pede o código.
  if(failure?.code==='insufficient_aal')redirect('/verificar?destino=/nova-password');
  if(failure)error('Não foi possível alterar a palavra-passe.','/nova-password');
  redirect('/app');
}

export async function acceptTerms(form:FormData){
 if(!acceptedLegal(form))error('Tem de aceitar os dois textos para continuar.','/aceitar-termos');
 const {client}=await identity();
 const {error:failure}=await client.rpc('record_legal_acceptance',{expected_terms:LEGAL_VERSION,expected_privacy:LEGAL_VERSION});
 if(failure)error('Não foi possível registar a aceitação. Tente novamente ou contacte o profissional.','/aceitar-termos');
 redirect('/app');
}
