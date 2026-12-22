// Galeria de fotos: cada evento é uma pasta no Google Drive do MAG e cada foto é um arquivo dentro dela.
// Quem lê não precisa de login. Para criar, enviar ou apagar, o banco confere se a pessoa é da liderança.
import { comSlug } from '../../src/galeria/comum.js'

const DADOS = 'https://ep-silent-butterfly-bblxuuya.apirest.c-15.us-east-1.aws.neon.tech/neondb/rest/v1'
const PASTA_PRINCIPAL = 'Galeria do site MAG'
const ID = /^[\w-]{10,100}$/
const MAX_BYTES = 4_000_000 // a função da Vercel aceita até 4,5 MB por pedido

export class Recusado extends Error {
  constructor(status, mensagem) {
    super(mensagem)
    this.status = status
  }
}

export async function exigirAdmin(request, { fetch }) {
  const autorizacao = request.headers.get('authorization')
  if (!autorizacao) throw new Recusado(401, 'Entre na sua conta para mexer na galeria.')
  // o RLS só devolve a linha da própria pessoa, e só se ela for da liderança
  const r = await fetch(`${DADOS}/admins?select=user_id`, { headers: { Authorization: autorizacao, 'Accept-Profile': 'estudos' } })
  if (r.status === 401) throw new Recusado(401, 'Entre de novo na sua conta.')
  if (!r.ok) throw new Error(`banco ${r.status}: ${await r.text()}`)
  if (!(await r.json()).length) throw new Recusado(403, 'Só a liderança pode mexer na galeria.')
}

// ---------- Leitura ----------

/** Todos os eventos, do mais novo para o mais antigo, com as fotos na ordem de envio */
export async function listarEventos({ drive }) {
  const itens = await drive.listar()
  const doTipo = (tipo) => itens.filter((i) => i.appProperties.tipo === tipo)
  const porEvento = Map.groupBy(doTipo('foto'), (f) => f.parents?.[0])
  const eventos = doTipo('evento')
    .map((e) => ({
      id: e.id,
      titulo: e.name,
      data: e.appProperties.data,
      fotos: (porEvento.get(e.id) ?? [])
        .sort((a, b) => a.appProperties.ordem - b.appProperties.ordem)
        .map((f) => ({
          id: f.id,
          src: `/api/foto?id=${f.id}`,
          mini: `/api/foto?id=${f.id}&mini`,
          largura: Number(f.appProperties.largura),
          altura: Number(f.appProperties.altura),
        })),
    }))
    .sort((a, b) => b.data.localeCompare(a.data) || a.titulo.localeCompare(b.titulo, 'pt-BR'))
  return comSlug(eventos)
}

export async function abrirFoto(request, { drive }) {
  const { searchParams } = new URL(request.url)
  const mini = searchParams.has('mini')
  const foto = await drive.buscar(lerId(searchParams.get('id')), 'foto')
  if (!foto) throw new Recusado(404, 'Foto não encontrada.')
  const { corpo, tipo, definitivo } = await drive.abrir(foto, mini)
  return new Response(corpo, {
    headers: {
      'Content-Type': tipo,
      'X-Content-Type-Options': 'nosniff',
      'X-Robots-Tag': 'noindex',
      // 1 hora: depois de apagada, a foto não fica muito tempo guardada na Vercel
      'Cache-Control': definitivo ? 'public, max-age=3600, s-maxage=3600' : 'public, max-age=60, s-maxage=60',
    },
  })
}

// ---------- Só para a liderança (chamar exigirAdmin antes) ----------

function lerId(id) {
  if (!ID.test(id ?? '')) throw new Recusado(400, 'Pedido inválido.')
  return id
}

async function lerEvento(request) {
  const { titulo, data } = await request.json().catch(() => ({}))
  const nome = typeof titulo === 'string' ? titulo.trim() : ''
  if (!nome || nome.length > 80 || !/^\d{4}-\d{2}-\d{2}$/.test(data) || Number.isNaN(Date.parse(data))) {
    throw new Recusado(400, 'Confira o nome e a data do evento.')
  }
  return { nome, data }
}

export async function criarEvento(request, { drive }) {
  const { nome, data } = await lerEvento(request)
  const principal =
    (await drive.listar()).find((i) => i.appProperties.tipo === 'principal') ??
    (await drive.criarPasta(PASTA_PRINCIPAL, 'principal'))
  return drive.criarPasta(nome, 'evento', { pai: principal.id, data })
}

async function exigirItem(drive, id, tipo) {
  const item = await drive.buscar(lerId(id), tipo)
  if (!item) throw new Recusado(404, tipo === 'foto' ? 'Esta foto já foi apagada.' : 'Este evento não existe mais.')
  return item
}

export async function editarEvento(request, { drive }) {
  const { nome, data } = await lerEvento(request)
  const { id } = await exigirItem(drive, new URL(request.url).searchParams.get('id'), 'evento')
  return drive.editar(id, { name: nome, appProperties: { data } })
}

/** `tipo` é 'evento' ou 'foto'. Apagar o evento leva junto as fotos que estão na pasta. */
export async function apagar(request, tipo, { drive }) {
  const { id } = await exigirItem(drive, new URL(request.url).searchParams.get('id'), tipo)
  return drive.apagar(id)
}

/** Recebe a foto já reduzida e sem a localização (src/estudos/imagem.js) */
export async function receberFoto(request, { drive }) {
  const form = await request.formData()
  const [largura, altura, ordem] = ['largura', 'altura', 'ordem'].map((c) => Number(form.get(c)))
  if (![largura, altura, ordem].every((n) => Number.isSafeInteger(n) && n > 0)) throw new Recusado(400, 'Dados da foto inválidos.')
  const arquivo = form.get('foto')
  if (!arquivo || typeof arquivo === 'string') throw new Recusado(400, 'Faltou a foto.')
  if (arquivo.size > MAX_BYTES) throw new Recusado(413, 'Foto grande demais.')
  const bytes = Buffer.from(await arquivo.arrayBuffer())
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8 || bytes[2] !== 0xff) throw new Recusado(400, 'Formato de foto inválido.')
  const evento = await exigirItem(drive, form.get('evento'), 'evento')
  return drive.enviarFoto(bytes, {
    nome: `${evento.name} ${ordem}.jpg`,
    pai: evento.id,
    largura: String(largura),
    altura: String(altura),
    ordem: String(ordem),
  })
}

/** Transforma o resultado (ou o erro) em resposta */
export async function responder(acao) {
  const headers = { 'Cache-Control': 'no-store' }
  try {
    const resultado = await acao()
    return resultado instanceof Response ? resultado : Response.json(resultado, { headers })
  } catch (erro) {
    if (erro instanceof Recusado) return Response.json({ erro: erro.message }, { status: erro.status, headers })
    console.error('[galeria]', erro)
    return Response.json({ erro: 'Não deu certo agora. Tente de novo.' }, { status: 502, headers })
  }
}
