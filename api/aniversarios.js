// Arquivo .ics com o aniversário de cada pessoa: /api/aniversarios?p=12-22|Ana|Teens&p=…
// Vem de um endereço de verdade pelo mesmo motivo de api/lembrete.js (Safari do iPhone).
// Não consulta o banco: só monta o arquivo com o que a tela da liderança já mostra.
import { eventosAniversario } from '../src/estudos/aniversarios-evento.js'
import { montarIcs } from '../src/estudos/lembrete-evento.js'

export function GET(request) {
  const eventos = eventosAniversario(new URL(request.url).searchParams.getAll('p'))
  if (!eventos) return new Response('aniversários inválidos', { status: 400 })
  return new Response(montarIcs(eventos), {
    headers: {
      'Content-Type': 'text/calendar; charset=utf-8',
      'Content-Disposition': 'inline; filename="aniversarios-mag.ics"',
      'Cache-Control': 'no-store',
    },
  })
}
