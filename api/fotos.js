// Enviar e apagar fotos da galeria. Só para a liderança.
import { apagar, receberFoto } from './_lib/galeria.js'
import { soLideranca } from './_lib/rotas-galeria.js'

export const POST = soLideranca(receberFoto)
export const DELETE = soLideranca((request, ctx) => apagar(request, 'foto', ctx))
