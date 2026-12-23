// Modelos dos e-mails do login do MAG Hub (Neon Auth → webhook → Resend).
// HTML de e-mail: tabelas e estilos inline, sem fontes da web (os clientes ignoram).

const SITE = 'https://www.magzs.com.br'
const LOGO = `${SITE}/assets/img/email/logo-mag-violeta.png`

// Claro de propósito: o Gmail do celular inverte e-mails escuros no modo escuro
// e esconde o texto branco. Um e-mail claro é invertido para escuro de forma legível.
const COR = {
  fundo: '#f4f2fa',
  card: '#ffffff',
  linha: '#e4e0ef',
  texto: '#111114',
  sub: '#4a4a55',
  fraco: '#7a7a85',
  violeta: '#5a3be0',
  lilas: '#5a3be0',
  rotulo: '#5a3be0',
  codigoFundo: '#eeeaff',
}

const TITULO = "font-family:'Arial Black',Arial,Helvetica,sans-serif"
const CORPO = 'font-family:Arial,Helvetica,sans-serif'
const MONO = "font-family:'Courier New',Courier,monospace"

export function esc(s = '') {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function primeiroNome(user) {
  const n = (user && user.name ? String(user.name) : '').trim().split(/\s+/)[0]
  return n || ''
}

function minutosAte(iso) {
  if (!iso) return null
  const m = Math.round((new Date(iso).getTime() - Date.now()) / 60000)
  return Number.isFinite(m) && m > 0 ? m : null
}

function validade(iso) {
  const m = minutosAte(iso)
  if (!m) return ''
  if (m >= 90) return `Vale por cerca de ${Math.round(m / 60)} horas.`
  if (m >= 55) return 'Vale por 1 hora.'
  return `Vale por ${m} minutos.`
}

// Textos por tipo de e-mail
const TEXTOS = {
  'forget-password': {
    assunto: 'Trocar sua senha • MAG Hub',
    rotulo: 'Nova senha',
    titulo: ['Bora criar', 'uma nova senha'],
    texto: 'Alguém (esperamos que você) pediu para trocar a senha da sua conta no MAG Hub.',
    botao: 'Criar nova senha',
    codigo: 'Use este código para criar sua nova senha:',
    rodape: 'Se não foi você, é só ignorar este e-mail. Sua senha atual continua valendo.',
  },
  'email-verification': {
    assunto: 'Confirme seu e-mail • MAG Hub',
    rotulo: 'Confirmação',
    titulo: ['Falta só', 'confirmar'],
    texto: 'Que bom ter você no MAG Hub! Confirme seu e-mail para garantir o acesso à sua conta.',
    botao: 'Confirmar e-mail',
    codigo: 'Use este código para confirmar seu e-mail:',
    rodape: 'Se você não criou uma conta no MAG Hub, é só ignorar este e-mail.',
  },
  'sign-in': {
    assunto: 'Seu acesso • MAG Hub',
    rotulo: 'Entrar',
    titulo: ['Seu acesso', 'chegou'],
    texto: 'Use o botão abaixo para entrar no MAG Hub.',
    botao: 'Entrar no MAG Hub',
    codigo: 'Use este código para entrar:',
    rodape: 'Se não foi você que pediu, é só ignorar este e-mail.',
  },
}

function layout({ rotulo, titulo, saudacao, texto, miolo, rodape, preheader }) {
  return `<!doctype html>
<html lang="pt-BR"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light"><meta name="supported-color-schemes" content="light">
<title>${esc(titulo.join(' '))}</title>
</head>
<body style="margin:0;padding:0;background:${COR.fundo};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:${COR.fundo};">${esc(preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${COR.fundo}" style="background:${COR.fundo};">
<tr><td align="center" style="padding:40px 16px;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:520px;">
    <tr><td align="left" style="padding:0 8px 28px;">
      <a href="${SITE}/" style="text-decoration:none;"><img src="${LOGO}" width="120" alt="MAG Zona Sul" style="display:block;border:0;width:120px;height:auto;"></a>
    </td></tr>
    <tr><td bgcolor="${COR.card}" style="background:${COR.card};border:1px solid ${COR.linha};border-radius:20px;padding:36px 32px;">
      <p style="margin:0 0 18px;${MONO};font-size:12px;letter-spacing:3px;text-transform:uppercase;color:${COR.rotulo};font-weight:bold;">&mdash;&mdash;&nbsp; ${esc(rotulo)}</p>
      <h1 style="margin:0 0 22px;${TITULO};font-size:30px;line-height:1.05;text-transform:uppercase;color:${COR.texto};font-weight:900;">${esc(titulo[0])}<br><span style="color:${COR.lilas};">${esc(titulo[1])}</span></h1>
      ${saudacao ? `<p style="margin:0 0 10px;${CORPO};font-size:16px;line-height:1.55;color:${COR.texto};">${esc(saudacao)}</p>` : ''}
      <p style="margin:0 0 26px;${CORPO};font-size:16px;line-height:1.55;color:${COR.sub};">${esc(texto)}</p>
      ${miolo}
      <p style="margin:26px 0 0;padding-top:20px;border-top:1px solid ${COR.linha};${CORPO};font-size:13px;line-height:1.55;color:${COR.fraco};">${esc(rodape)}</p>
    </td></tr>
    <tr><td align="center" style="padding:28px 8px 0;">
      <p style="margin:0 0 6px;${CORPO};font-size:13px;line-height:1.5;color:${COR.sub};font-style:italic;">&ldquo;Lâmpada para os meus pés é a tua palavra.&rdquo; &mdash; Salmos 119:105</p>
      <p style="margin:0;${MONO};font-size:11px;letter-spacing:2px;text-transform:uppercase;color:${COR.fraco};">
        <span style="color:${COR.violeta};">&#10022;</span>&nbsp; MAG Zona Sul &middot; Comunidade da Graça &middot; <a href="${SITE}/" style="color:${COR.fraco};text-decoration:underline;">magzs.com.br</a>
      </p>
    </td></tr>
  </table>
</td></tr>
</table>
</body></html>`
}

function botao(url, texto) {
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
<td bgcolor="${COR.violeta}" style="border-radius:999px;background:${COR.violeta};">
<a href="${esc(url)}" target="_blank" style="display:inline-block;padding:15px 30px;${CORPO};font-size:16px;font-weight:bold;color:#ffffff;text-decoration:none;border-radius:999px;">${esc(texto)} &rarr;</a>
</td></tr></table>
<p style="margin:18px 0 0;${CORPO};font-size:12px;line-height:1.5;color:${COR.fraco};">Se o botão não funcionar, copie este link no navegador:<br><a href="${esc(url)}" style="color:${COR.lilas};word-break:break-all;">${esc(url)}</a></p>`
}

function blocoCodigo(codigo) {
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
<td style="border:1px solid ${COR.violeta};border-radius:14px;padding:16px 26px;background:${COR.codigoFundo};">
<span style="${MONO};font-size:32px;font-weight:bold;letter-spacing:10px;color:${COR.texto};">${esc(codigo)}</span>
</td></tr></table>`
}

// Monta { subject, html, text } a partir do evento do Neon Auth
export function montarEmail(evento) {
  const { event_type, event_data = {}, user = {} } = evento
  const tipo = event_type === 'send.otp' ? event_data.otp_type : event_data.link_type
  const t = TEXTOS[tipo] || TEXTOS['sign-in']
  const nome = primeiroNome(user)
  const saudacao = nome ? `Oi, ${nome}!` : 'Oi!'
  const vale = validade(event_data.expires_at)

  if (event_type === 'send.otp') {
    const codigo = String(event_data.otp_code || '')
    const html = layout({
      rotulo: t.rotulo,
      titulo: t.titulo,
      saudacao,
      texto: `${t.codigo}`,
      miolo: blocoCodigo(codigo) + (vale ? `<p style="margin:14px 0 0;${CORPO};font-size:13px;color:${COR.fraco};">${esc(vale)}</p>` : ''),
      rodape: t.rodape,
      preheader: `Seu código: ${codigo}`,
    })
    const text = `${saudacao}\n\n${t.codigo} ${codigo}\n${vale}\n\n${t.rodape}\n\nMAG Zona Sul · magzs.com.br`
    return { subject: `${codigo} é o seu código • MAG Hub`, html, text }
  }

  // junto do texto, "Vale por 1 hora" pareceria falar do acesso à conta
  const valeLink = vale.replace('Vale', 'Este link vale')
  const url = String(event_data.link_url || '')
  const html = layout({
    rotulo: t.rotulo,
    titulo: t.titulo,
    saudacao,
    texto: `${t.texto}${valeLink ? ' ' + valeLink : ''}`,
    miolo: botao(url, t.botao),
    rodape: t.rodape,
    preheader: t.texto,
  })
  const text = `${saudacao}\n\n${t.texto} ${valeLink}\n\n${t.botao}: ${url}\n\n${t.rodape}\n\nMAG Zona Sul · magzs.com.br`
  return { subject: t.assunto, html, text }
}
