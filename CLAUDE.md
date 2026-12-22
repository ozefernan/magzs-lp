# MAG Zona Sul

Site em Vite sem framework: landing (`/`) e área logada (`/estudos/`).
Textos, código e commits em português.

## Verificação

- Rode `npm run check` (build e testes) uma vez no final. Não repita testes que já passaram nem faça benchmarks, a menos que eu peça.
- Em login, banco ou salvamento de dados, verifique o quanto precisar.
- Faça só o que foi pedido. Liste outras melhorias no final.

## O que o código não mostra

- Não mude `slug`, ids de seção nem `campo` já publicados: o progresso e as anotações das pessoas são salvos por essas chaves.
- O banco Neon é compartilhado com outros apps. Use só o schema `estudos`. Quem protege os dados de cada conta é o RLS; mesmo assim, filtre as leituras por `user_id`, porque admins também podem ler o progresso dos outros.
- O repo é público: nunca coloque chaves nele. `RESEND_API_KEY` fica na Vercel.
- E-mails usam fundo claro porque o Gmail do celular inverte os escuros e esconde o texto.
- O domínio é magzs.com.br; magzs.com não é nosso.
- Na volta das férias, além de `RETORNO` em `src/encontro.js`, atualize a faixa, a agenda e o contato no `index.html`.
