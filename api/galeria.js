// Lista aberta da galeria: /api/galeria (tudo) ou /api/galeria?resumo (capas dos 3 eventos mais novos)
import { driveAtivo } from './_lib/drive.js'
import { listarEventos, responder } from './_lib/galeria.js'
import { drive } from './_lib/rotas-galeria.js'

export async function GET(request) {
  const resposta = await responder(async () => {
    // sem as chaves do Google, a galeria só aparece vazia
    const eventos = driveAtivo() ? (await listarEventos({ drive })).filter((e) => e.fotos.length) : []
    if (!new URL(request.url).searchParams.has('resumo')) return { albuns: eventos }
    return { albuns: eventos.slice(0, 3).map(({ fotos, ...e }) => ({ ...e, capa: fotos[0].mini, total: fotos.length })) }
  })
  // a Vercel guarda por 30 s: o que for apagado some rápido da lista
  if (resposta.ok) resposta.headers.set('Cache-Control', 'public, max-age=0, s-maxage=30')
  return resposta
}
