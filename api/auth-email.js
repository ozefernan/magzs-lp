// Webhook do Neon Auth: recebe send.otp / send.magic_link e manda o e-mail
// com a cara do MAG pelo Resend. Precisa da variável RESEND_API_KEY na Vercel.
import crypto from 'node:crypto'
import { montarEmail } from './_lib/email.js'

const NEON_AUTH_BASE_URL =
  process.env.NEON_AUTH_BASE_URL ||
  'https://ep-silent-butterfly-bblxuuya.neonauth.c-15.us-east-1.aws.neon.tech/neondb/auth'
const REMETENTE = process.env.EMAIL_FROM || 'MAG Zona Sul <nao-responda@magzs.com.br>'

let jwksCache = null
let jwksEm = 0

async function chavePublica(kid) {
  const velho = Date.now() - jwksEm > 10 * 60 * 1000
  if (!jwksCache || velho || !jwksCache.keys.some((k) => k.kid === kid)) {
    const r = await fetch(`${NEON_AUTH_BASE_URL}/.well-known/jwks.json`)
    if (!r.ok) throw new Error(`JWKS ${r.status}`)
    jwksCache = await r.json()
    jwksEm = Date.now()
  }
  const jwk = jwksCache.keys.find((k) => k.kid === kid)
  if (!jwk) throw new Error('chave desconhecida')
  return crypto.createPublicKey({ key: jwk, format: 'jwk' })
}

async function verificar(corpo, headers) {
  const assinatura = headers.get('neon-better-auth-signature')
  const kid = headers.get('neon-better-auth-signature-kid')
  const ts = headers.get('neon-better-auth-timestamp')
  if (!assinatura || !kid || !ts) throw new Error('cabeçalhos ausentes')

  const [cab, vazio, sig] = assinatura.split('.')
  if (vazio !== '') throw new Error('formato inválido')

  const payloadB64 = Buffer.from(corpo, 'utf8').toString('base64url')
  const assinadoB64 = Buffer.from(`${ts}.${payloadB64}`, 'utf8').toString('base64url')
  const ok = crypto.verify(
    null,
    Buffer.from(`${cab}.${assinadoB64}`),
    await chavePublica(kid),
    Buffer.from(sig, 'base64url'),
  )
  if (!ok) throw new Error('assinatura inválida')
  if (Math.abs(Date.now() - parseInt(ts, 10)) > 5 * 60 * 1000) throw new Error('evento antigo')
  return JSON.parse(corpo)
}

export async function POST(request) {
  const corpo = await request.text()
  let evento
  try {
    evento = await verificar(corpo, request.headers)
  } catch (e) {
    console.warn('[auth-email] recusado:', e.message)
    return new Response('assinatura inválida', { status: 401 })
  }

  if (evento.event_type !== 'send.otp' && evento.event_type !== 'send.magic_link') {
    return new Response(null, { status: 204 })
  }
  if (evento.event_data && evento.event_data.delivery_preference === 'sms') {
    return new Response(null, { status: 204 })
  }

  const para = evento.user && evento.user.email
  if (!para) return new Response('sem destinatário', { status: 400 })
  if (!process.env.RESEND_API_KEY) {
    console.error('[auth-email] RESEND_API_KEY não configurada')
    return new Response('sem chave', { status: 500 })
  }

  const { subject, html, text } = montarEmail(evento)
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
      // Retentativas do Neon mandam o mesmo event_id: o Resend não duplica.
      'Idempotency-Key': `neon-${evento.event_id}`,
    },
    body: JSON.stringify({ from: REMETENTE, to: [para], subject, html, text }),
  })
  if (!r.ok) {
    console.error('[auth-email] Resend', r.status, await r.text())
    return new Response('falha no envio', { status: 502 })
  }
  return new Response(null, { status: 200 })
}

export function GET() {
  return new Response('ok', { status: 200 })
}
