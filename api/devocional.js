// Arquivo .ics da agenda do devocional: /api/devocional?hora=07:00&dias=1,3&m=5|Louvor&m=10|Leitura
// Vem de um endereço de verdade pelo mesmo motivo de api/lembrete.js (Safari do iPhone).
import { agendaDaBusca, eventoDevocional } from '../src/estudos/devocional-evento.js'
import { montarIcs } from '../src/estudos/lembrete-evento.js'

export function GET(request) {
  const evento = eventoDevocional(agendaDaBusca(new URL(request.url).searchParams))
  if (!evento) return new Response('agenda inválida', { status: 400 })
  return new Response(montarIcs(evento), {
    headers: {
      'Content-Type': 'text/calendar; charset=utf-8',
      'Content-Disposition': 'inline; filename="devocional.ics"',
      'Cache-Control': 'no-store',
    },
  })
}
