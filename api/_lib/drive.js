// Google Drive da conta do MAG, com as mesmas chaves do hub do acampa (repo acamp-hub, lib/drive.ts).
// A permissão é drive.file: o site só enxerga o que ele mesmo criou, nunca o resto do Drive.
// Variáveis na Vercel: GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET e GOOGLE_REFRESH_TOKEN.
const API = 'https://www.googleapis.com/drive/v3/files'
const UPLOAD = 'https://www.googleapis.com/upload/drive/v3/files'
const PASTA = 'application/vnd.google-apps.folder'

// Marca do que é da galeria. O hub guarda na mesma conta os registros que cada acampante mandou,
// e nada sem esta marca pode sair pelo site.
const MARCA = { galeria: 'mag' }
const CAMPOS = 'id,name,mimeType,trashed,parents,appProperties,thumbnailLink'

export const driveAtivo = (env = process.env) =>
  Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET && env.GOOGLE_REFRESH_TOKEN)

export function criarDrive({ fetch, env = process.env }) {
  let acesso = null // { token, ate }

  async function token() {
    if (acesso && acesso.ate > Date.now() + 60_000) return acesso.token
    const r = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      body: new URLSearchParams({
        client_id: env.GOOGLE_CLIENT_ID,
        client_secret: env.GOOGLE_CLIENT_SECRET,
        refresh_token: env.GOOGLE_REFRESH_TOKEN,
        grant_type: 'refresh_token',
      }),
    })
    if (!r.ok) throw new Error(`token do Google ${r.status}: ${(await r.text()).slice(0, 200)}`)
    const { access_token, expires_in } = await r.json()
    acesso = { token: access_token, ate: Date.now() + expires_in * 1000 }
    return access_token
  }

  const pedir = async (url, opcoes = {}) =>
    fetch(url, { ...opcoes, headers: { ...opcoes.headers, Authorization: `Bearer ${await token()}` } })

  async function json(url, opcoes) {
    const r = await pedir(url, opcoes)
    if (!r.ok) throw new Error(`Drive ${r.status}: ${(await r.text()).slice(0, 200)}`)
    return r.json()
  }

  const enviarJson = (url, method, dados) =>
    json(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(dados) })

  /** Tudo que é da galeria e está fora da lixeira: a pasta principal, os eventos e as fotos */
  async function listar() {
    const itens = []
    let pagina
    do {
      const busca = new URLSearchParams({
        q: "appProperties has { key='galeria' and value='mag' } and trashed = false",
        fields: 'nextPageToken,files(id,name,parents,appProperties)',
        pageSize: '1000',
        ...(pagina && { pageToken: pagina }),
      })
      const r = await json(`${API}?${busca}`)
      itens.push(...r.files)
      pagina = r.nextPageToken
    } while (pagina)
    return itens
  }

  /** Um item da galeria, ou null se não existir, estiver na lixeira ou for de outro lugar */
  async function buscar(id, tipo) {
    const r = await pedir(`${API}/${id}?fields=${CAMPOS}`)
    if (r.status === 404) return null
    if (!r.ok) throw new Error(`Drive ${r.status}: ${(await r.text()).slice(0, 200)}`)
    const item = await r.json()
    const nosso = item.appProperties?.galeria === MARCA.galeria && item.appProperties.tipo === tipo
    return nosso && !item.trashed ? item : null
  }

  return {
    listar,
    buscar,
    criarPasta: (nome, tipo, { pai, ...extras } = {}) =>
      enviarJson(`${API}?fields=id`, 'POST', {
        name: nome,
        mimeType: PASTA,
        appProperties: { ...MARCA, tipo, ...extras },
        ...(pai && { parents: [pai] }),
      }),
    editar: (id, dados) => enviarJson(`${API}/${id}?fields=id`, 'PATCH', dados),
    /** Lixeira do Drive: dá para recuperar por 30 dias */
    apagar: (id) => enviarJson(`${API}/${id}?fields=id`, 'PATCH', { trashed: true }),
    enviarFoto(bytes, { nome, pai, ...extras }) {
      const corte = `corte-${crypto.randomUUID()}`
      const dados = { name: nome, parents: [pai], appProperties: { ...MARCA, tipo: 'foto', ...extras } }
      return json(`${UPLOAD}?uploadType=multipart&fields=id`, {
        method: 'POST',
        headers: { 'Content-Type': `multipart/related; boundary=${corte}` },
        body: Buffer.concat([
          Buffer.from(`--${corte}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(dados)}\r\n--${corte}\r\nContent-Type: image/jpeg\r\n\r\n`),
          bytes,
          Buffer.from(`\r\n--${corte}--`),
        ]),
      })
    },
    /** Conteúdo da foto; `mini` usa a miniatura que o Drive gera (pode demorar um pouco após o envio) */
    async abrir(foto, mini) {
      if (mini && foto.thumbnailLink) {
        const r = await pedir(foto.thumbnailLink.replace(/=s\d+$/, '=s800'))
        if (r.ok) return { corpo: r.body, tipo: r.headers.get('content-type'), definitivo: true }
      }
      const r = await pedir(`${API}/${foto.id}?alt=media`)
      if (!r.ok) throw new Error(`Drive ${r.status} ao abrir a foto`)
      return { corpo: r.body, tipo: 'image/jpeg', definitivo: !mini }
    },
  }
}
