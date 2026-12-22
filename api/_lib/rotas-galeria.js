// Liga as rotas da galeria ao Drive de verdade.
import { criarDrive, driveAtivo } from './drive.js'
import { exigirAdmin, Recusado, responder } from './galeria.js'

export const drive = criarDrive({ fetch })

/** Rota que só a liderança usa: confere a pessoa antes de qualquer coisa */
export const soLideranca = (acao) => (request) =>
  responder(async () => {
    await exigirAdmin(request, { fetch })
    if (!driveAtivo()) throw new Recusado(503, 'Falta ligar o Google Drive nas configurações da Vercel.')
    return acao(request, { drive })
  })
