// Arquivo .ics do lembrete diário: /api/lembrete?estudo=<slug>&hora=07:00
// Precisa vir de um endereço de verdade: o Safari do iPhone só abre a tela de
// adicionar ao calendário assim, não com arquivo gerado na página.
import { buscarEstudo } from '../src/estudos/conteudo/index.js'
import { eventoLembrete, montarIcs } from '../src/estudos/lembrete-evento.js'

export function GET(request) {
  const { searchParams } = new URL(request.url)
  const evento = eventoLembrete(buscarEstudo(searchParams.get('estudo')), searchParams.get('hora'))
  if (!evento) return new Response('lembrete inválido', { status: 400 })
  return new Response(montarIcs(evento), {
    headers: {
      'Content-Type': 'text/calendar; charset=utf-8',
      'Content-Disposition': 'inline; filename="lembrete-estudo.ics"',
      'Cache-Control': 'no-store',
    },
  })
}
