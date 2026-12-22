// Enviar (POST) e apagar (DELETE) fotos da galeria. Só para a liderança; ver api/_lib/galeria.js
import { del, put } from '@vercel/blob'
import { apagar, receberFoto, responder } from './_lib/galeria.js'

export const POST = (request) => responder(() => receberFoto(request, { fetch, put, del }))
export const DELETE = (request) => responder(() => apagar(request, { fetch, del }))
