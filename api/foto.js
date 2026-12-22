// Uma foto da galeria: /api/foto?id=<arquivo> ou, para o mosaico, /api/foto?id=<arquivo>&mini
import { abrirFoto, responder } from './_lib/galeria.js'
import { drive } from './_lib/rotas-galeria.js'

export const GET = (request) => responder(() => abrirFoto(request, { drive }))
