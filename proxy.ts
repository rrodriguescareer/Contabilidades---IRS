import { NextResponse, type NextRequest } from 'next/server';
import { renovarSessao, sessaoDoCodigo } from './lib/bd';
import { configuration } from './lib/public-config';
import { COOKIE, acertarCookies } from './lib/sessao-cookie';
/* O gabinete mudou-se para a gestão. As ligações antigas seguem para lá com
   um 307 imediato, antes de qualquer página começar a ser enviada. */
function gabineteMudou(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;
  if (!pathname.startsWith('/gabinete')) return null;
  const base = (process.env.NEXT_PUBLIC_GESTAO_URL || '').replace(/\/$/, '');
  if (!/^https:\/\//.test(base)) return null;
  const partes = pathname.split('/').filter(Boolean); // ['gabinete', id?, 'relatorio'?]
  const id = /^[0-9a-f-]{36}$/i.test(partes[1] || '') ? partes[1] : '';
  const destino = new URL(id && partes[2] === 'relatorio' ? `${base}/relatorio/${id}` : `${base}/irs`);
  if (id && partes[2] !== 'relatorio') destino.searchParams.set('processo', id);
  for (const k of ['processo', 'aba', 'separador']) {
    const v = searchParams.get(k);
    if (v && /^[a-z0-9-]{1,40}$/i.test(v)) destino.searchParams.set(k, v);
  }
  return NextResponse.redirect(destino, 307);
}

/** A sessão do cookie, conferida na base. Se a base não responder, deixa-se
    seguir: a página trata do erro, em vez de se mandar a pessoa entrar de novo. */
async function lerSessao(pedido: NextRequest) {
  const codigo = pedido.cookies.get(COOKIE)?.value;
  if (!codigo) return { sessao: null, prolongar: null };
  try {
    const sessao = await sessaoDoCodigo(codigo);
    if (sessao?.renovar) await renovarSessao(sessao.id);
    return { sessao, prolongar: sessao?.renovar ? codigo : null };
  } catch (e) {
    console.error(JSON.stringify({ event: 'rr_proxy_sessao', erro: String((e as Error)?.message || e) }));
    return { sessao: undefined, prolongar: null };
  }
}

export async function proxy(request: NextRequest) {
  const mudou = gabineteMudou(request);
  if (mudou) return mudou;
  if (!configuration()) return NextResponse.next({ request });
  // Quem autoriza mesmo é identity(), com as regras da base de dados. Aqui só
  // se corta quem não tem sessão, antes de a página começar a ser enviada.
  const { sessao, prolongar } = await lerSessao(request);

  if (sessao === null) {
    // Um pedido de dados não deve receber uma página de entrada: responde 401
    // e quem chamou trata do caso.
    if (request.nextUrl.pathname.startsWith('/api/')) return NextResponse.json({ erro: 'Sessão expirada.' }, { status: 401 });
    const entrada = request.nextUrl.clone();
    const destino = request.nextUrl.pathname + request.nextUrl.search;
    entrada.pathname = '/entrar';
    entrada.search = '';
    if (destino && destino !== '/entrar') entrada.searchParams.set('destino', destino);
    const saida = NextResponse.redirect(entrada);
    saida.headers.set('Cache-Control', 'private, no-store');
    return acertarCookies(request, saida, null);
  }

  const response = NextResponse.next({ request });
  response.headers.set('Cache-Control', 'private, no-store');
  return acertarCookies(request, response, prolongar);
}
export const config = { matcher: ['/app/:path*','/gabinete/:path*','/gabinete','/nova-password','/onboarding','/perfil','/pagamento','/convites/:path*','/aceitar-termos','/verificar','/seguranca','/seguranca/:path*'] };
