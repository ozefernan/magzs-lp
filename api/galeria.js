// Lista aberta da galeria: /api/galeria (tudo) ou /api/galeria?resumo (capas dos 3 eventos mais novos)
import { listarAlbuns, responder } from './_lib/galeria.js'

export async function GET(request) {
  const resposta = await responder(async () => {
    const albuns = await listarAlbuns({ fetch })
    if (!new URL(request.url).searchParams.has('resumo')) return { albuns }
    return { albuns: albuns.slice(0, 3).map(({ fotos, ...a }) => ({ ...a, capa: fotos[0].mini, total: fotos.length })) }
  })
  // a Vercel guarda por 30 s: uma foto apagada some rápido do site
  if (resposta.ok) resposta.headers.set('Cache-Control', 'public, max-age=0, s-maxage=30')
  return resposta
}
