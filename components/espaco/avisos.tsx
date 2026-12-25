import { clientePublico } from '@/lib/bd';
import { configuration } from '@/lib/base-de-dados';
import e from './avisos.module.css';

type Aviso = { id: string; mensagem: string; tom: string };

/* A faixa de avisos, no topo da plataforma. Lida sem sessão: são
   avisos para toda a gente, e a política só devolve os que estão no ar. */
export async function FaixaDeAvisos() {
  if (!configuration()) return null;

  const { data } = await clientePublico()
    .from('avisos')
    .select('id,mensagem,tom')
    .eq('no_irs', true)
    .order('criado_em', { ascending: false });

  const avisos = (data || []) as Aviso[];
  if (avisos.length === 0) return null;

  return (
    <div className={e.faixa} role="status">
      {avisos.map((a) => (
        <p key={a.id} className={e.aviso} data-tom={a.tom}>
          {a.mensagem}
        </p>
      ))}
    </div>
  );
}
