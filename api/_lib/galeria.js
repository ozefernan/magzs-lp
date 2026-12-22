// Galeria de fotos: os arquivos ficam no Vercel Blob e a lista no banco (estudos.albuns e estudos.fotos).
// Nenhuma senha do banco passa por aqui. Quem lê usa um token anônimo, e quem envia ou apaga usa o
// próprio login, então quem decide o que cada um pode fazer é o RLS.

import { comSlug } from '../../src/galeria/comum.js'

const AUTH =
  process.env.NEON_AUTH_BASE_URL ||
  'https://ep-silent-butterfly-bblxuuya.neonauth.c-15.us-east-1.aws.neon.tech/neondb/auth'
const DADOS = 'https://ep-silent-butterfly-bblxuuya.apirest.c-15.us-east-1.aws.neon.tech/neondb/rest/v1'

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i
const MAX_BYTES = 2_000_000 // cada arquivo; a função da Vercel aceita até 4,5 MB por pedido

class Recusado extends Error {
  constructor(status, mensagem) {
    super(mensagem)
    this.status = status
  }
}

async function banco(fetch, token, caminho, opcoes = {}) {
  const r = await fetch(`${DADOS}/${caminho}`, {
    ...opcoes,
    headers: {
      Authorization: `Bearer ${token}`,
      'Accept-Profile': 'estudos',
      'Content-Profile': 'estudos',
      'Content-Type': 'application/json',
      ...opcoes.headers,
    },
  })
  if (r.status === 401) throw new Recusado(401, 'Entre de novo na sua conta.')
  if (!r.ok) throw new Error(`banco ${r.status}: ${await r.text()}`)
  return r.status === 204 ? null : r.json()
}

// ---------- Leitura (aberta) ----------

let anonimo = null // { token, ate }

async function tokenAnonimo(fetch) {
  if (anonimo && anonimo.ate > Date.now()) return anonimo.token
  const r = await fetch(`${AUTH}/token/anonymous`)
  if (!r.ok) throw new Error(`token anônimo ${r.status}`)
  const { token } = await r.json()
  // vale 1 hora; troca antes disso
  anonimo = { token, ate: Date.now() + 30 * 60_000 }
  return token
}

/** Eventos com foto, do mais novo para o mais antigo */
export async function listarAlbuns({ fetch }) {
  const token = await tokenAnonimo(fetch)
  const [albuns, fotos] = await Promise.all([
    banco(fetch, token, 'albuns?select=id,titulo,data&order=data.desc,criado_em.desc'),
    banco(fetch, token, 'fotos?select=album_id,src,mini,largura,altura&order=ordem,id'),
  ])
  const porAlbum = Map.groupBy(fotos, (f) => f.album_id)
  return comSlug(albuns.filter((a) => porAlbum.has(a.id)))
    .map((a) => ({ ...a, fotos: porAlbum.get(a.id).map(({ album_id, ...foto }) => foto) }))
}

// ---------- Envio e exclusão (só liderança) ----------

async function exigirAdmin(request, fetch) {
  const token = request.headers.get('authorization')?.replace(/^Bearer /, '')
  if (!token) throw new Recusado(401, 'Entre na sua conta para mexer na galeria.')
  // o RLS só devolve a linha da própria pessoa
  const linhas = await banco(fetch, token, 'admins?select=user_id')
  if (!linhas.length) throw new Recusado(403, 'Só a liderança pode mexer na galeria.')
  return token
}

async function lerJpeg(arquivo) {
  if (!arquivo || typeof arquivo === 'string') throw new Recusado(400, 'Faltou a foto.')
  if (arquivo.size > MAX_BYTES) throw new Recusado(413, 'Foto grande demais.')
  const bytes = Buffer.from(await arquivo.arrayBuffer())
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8 || bytes[2] !== 0xff) throw new Recusado(400, 'Formato de foto inválido.')
  return bytes
}

/** Recebe a foto já reduzida pelo navegador (src/estudos/imagem.js), nas versões grande e mini */
export async function receberFoto(request, { fetch, put, del }) {
  const token = await exigirAdmin(request, fetch)
  const form = await request.formData()
  const album = String(form.get('album'))
  const [largura, altura, ordem] = ['largura', 'altura', 'ordem'].map((c) => Number(form.get(c)))
  if (!UUID.test(album) || ![largura, altura, ordem].every((n) => Number.isSafeInteger(n) && n > 0)) {
    throw new Recusado(400, 'Dados da foto inválidos.')
  }
  const versoes = [await lerJpeg(form.get('grande')), await lerJpeg(form.get('mini'))]

  const nome = crypto.randomUUID()
  const opcoes = { access: 'public', contentType: 'image/jpeg' }
  const envios = await Promise.allSettled([
    put(`galeria/${album}/${nome}.jpg`, versoes[0], opcoes),
    put(`galeria/${album}/${nome}-mini.jpg`, versoes[1], opcoes),
  ])
  try {
    const falha = envios.find((e) => e.status === 'rejected')
    if (falha) throw falha.reason
    const [src, mini] = envios.map((e) => e.value.url)
    const [foto] = await banco(fetch, token, 'fotos', {
      method: 'POST',
      headers: { Prefer: 'return=representation' },
      body: JSON.stringify({ album_id: album, src, mini, largura, altura, ordem }),
    })
    return foto
  } catch (erro) {
    // sem a linha no banco, o arquivo ficaria público e sem ninguém saber
    const urls = envios.filter((e) => e.status === 'fulfilled').map((e) => e.value.url)
    if (urls.length) await del(urls).catch((e) => console.error('[fotos] arquivo sobrando', urls, e))
    throw erro
  }
}

/** Apaga uma foto (?foto=id) ou um evento inteiro (?album=id), com os arquivos */
export async function apagar(request, { fetch, del }) {
  const token = await exigirAdmin(request, fetch)
  const { searchParams } = new URL(request.url)
  const foto = searchParams.get('foto')
  const album = searchParams.get('album')
  if (!UUID.test(foto ?? album ?? '')) throw new Recusado(400, 'Pedido inválido.')
  const filtro = foto ? `id=eq.${foto}` : `album_id=eq.${album}`
  const linhas = await banco(fetch, token, `fotos?select=src,mini&${filtro}`)
  // arquivos primeiro: se algo falhar no meio, a foto continua na lista e dá para tentar de novo
  if (linhas.length) await del(linhas.flatMap((l) => [l.src, l.mini]))
  await banco(fetch, token, foto ? `fotos?id=eq.${foto}` : `albuns?id=eq.${album}`, {
    method: 'DELETE',
    headers: { Prefer: 'return=minimal' },
  })
}

/** Transforma o resultado (ou o erro) em resposta */
export async function responder(acao) {
  const headers = { 'Cache-Control': 'no-store' }
  try {
    return Response.json((await acao()) ?? { ok: true }, { headers })
  } catch (erro) {
    if (erro instanceof Recusado) return Response.json({ erro: erro.message }, { status: erro.status, headers })
    console.error('[galeria]', erro)
    return Response.json({ erro: 'Não deu certo agora. Tente de novo.' }, { status: 502, headers })
  }
}
