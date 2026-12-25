const EMAIL = 'contabilidade.rubenrodrigues@gmail.com';

/* Apagar a conta anterior ou sair de outro agregado mexe em dados que podem
   ser de outra pessoa, e saber um NIF não prova que ele é de quem o escreve.
   Por isso não há aqui nenhuma ação: o contabilista confirma a identidade e
   trata do caso. Não se promete que já foi avisado: neste passo a conta ainda
   pode não existir, e sem ela o alerta do gabinete não chega a ser criado. */
export function ResolverNif({ tipo }: { tipo: 'conta' | 'agregado' }) {
  const assunto = tipo === 'conta' ? 'NIF já usado noutra conta' : 'NIF já consta noutro agregado';
  return (
    <section className="cartao pilha pilha-4" style={{ borderColor: '#f3cdc9' }}>
      <h2>{tipo === 'conta' ? 'Já existe uma conta com este NIF' : 'Este NIF está noutro agregado'}</h2>
      <p className="suave">
        Para proteger os dados de todos, sou eu que trato destes casos, depois de confirmar a sua
        identidade. Nada foi alterado.
      </p>
      <p className="suave">
        Escreva-me para <strong>{EMAIL}</strong> a partir do email com que se registou. Não envie o
        NIF nem a senha das Finanças na mensagem.
      </p>
      <div className="acoes-membro">
        <a className="btn" href={`mailto:${EMAIL}?subject=${encodeURIComponent(assunto)}`}>Escrever ao contabilista</a>
        <a className="btn btn-texto" href="/onboarding">Corrigir o NIF</a>
      </div>
    </section>
  );
}
