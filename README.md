# Contabilidades — Portal IRS

O portal dos clientes de IRS: registo, agregado, rendimentos e documentos,
pagamento, mensagens e acompanhamento até à liquidação. A Gestão
([Contabilidades---Clientes](https://github.com/rrodriguescareer/Contabilidades---Clientes))
trata do outro lado, e é nela que está o esquema da base de dados.

## Onde corre

No servidor próprio (Coolify, projeto **RR Contabilidade**), em três aplicações
e um PostgreSQL privado, sem porta pública:

| Aplicação | Endereço | Repositório |
|---|---|---|
| IRS | irs.rr-contabilidade.com | Contabilidades---IRS |
| Gestão | gestao.rr-contabilidade.com | Contabilidades---Clientes |
| Empresas | portal.rr-contabilidade.com | Contabilidades---Empresas |

Um push para `main` publica. O `Dockerfile` compila, e o Coolify só troca a
versão quando `/api/saude` responde. Os endereços públicos (`NEXT_PUBLIC_…`)
estão no `Dockerfile`; os segredos, nas variáveis do Coolify, só em execução
(lista em `.env.example`).

## Base de dados

A pasta `lib/bd` é o acesso à base e é **igual nas três aplicações** (há um
teste que o confirma): consultas, contas e sessões, dois fatores e ficheiros. A
aplicação entra com um utilizador sem privilégios (`rr_app`) e, em cada pedido,
veste o papel de quem o faz (`anon`, `authenticated` ou `service_role`): o que
cada um vê é decidido pelas regras de acesso da própria base. Os ficheiros dos
clientes também estão na base (`storage.contents`), por isso uma cópia de
segurança leva tudo.

## Pagamentos

Stripe, com checkout incorporado. O preço é calculado em cêntimos na base, fica
num orçamento que não muda, e só a confirmação do Stripe (webhook em
`/api/stripe`) dá um pagamento por feito. A fatura é emitida no Cegid.

## Testes

```sh
npm run typecheck
node --test tests/*.test.mjs
npm run build
```
