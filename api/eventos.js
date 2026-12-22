// Eventos da galeria (inclusive os que ainda não têm foto). Só para a liderança.
import { apagar, criarEvento, editarEvento, listarEventos } from './_lib/galeria.js'
import { soLideranca } from './_lib/rotas-galeria.js'

export const GET = soLideranca((_, ctx) => listarEventos(ctx))
export const POST = soLideranca(criarEvento)
export const PATCH = soLideranca(editarEvento)
export const DELETE = soLideranca((request, ctx) => apagar(request, 'evento', ctx))
