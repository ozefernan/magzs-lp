// Arquivo .ics do lembrete semanal da liderança: /api/aniversarios (sem dados de ninguém)
// Vem de um endereço de verdade pelo mesmo motivo de api/lembrete.js (Safari do iPhone).
import { eventoAniversarios } from '../src/estudos/aniversarios-evento.js'
import { montarIcs } from '../src/estudos/lembrete-evento.js'

export function GET() {
  return new Response(montarIcs(eventoAniversarios()), {
    headers: {
      'Content-Type': 'text/calendar; charset=utf-8',
      'Content-Disposition': 'inline; filename="aniversariantes-mag.ics"',
      'Cache-Control': 'no-store',
    },
  })
}
