// Máscaras dos campos do cadastro. Cada função recebe o que foi digitado ou
// colado e devolve o texto formatado; funcionam também com valor incompleto.

const digitos = (s) => String(s ?? '').replace(/\D/g, '');

/** "11912345678" → "(11) 91234-5678" (tira o +55 de número colado; aceita fixo) */
export function mascaraTelefone(texto) {
    let d = digitos(texto);
    if (d.length > 11 && d.startsWith('55')) d = d.slice(2);
    d = d.slice(0, 11);
    if (d.length < 3) return d && `(${d}`;
    const corte = d.length > 10 ? 7 : 6;
    return `(${d.slice(0, 2)}) ${d.slice(2, corte)}${d.length > corte ? `-${d.slice(corte)}` : ''}`;
}

/** "05032008" → "05/03/2008" */
export function mascaraData(texto) {
    const d = digitos(texto).slice(0, 8);
    return [d.slice(0, 2), d.slice(2, 4), d.slice(4)].filter(Boolean).join('/');
}

/** Link ou "@usuario" → só o nome de usuário */
export function mascaraInstagram(texto) {
    return String(texto ?? '')
        .trim()
        .replace(/^(https?:\/\/)?(www\.)?instagram\.com\//i, '')
        .replace(/[/?#].*$/, '')
        .replace(/[^\w.]/g, '')
        .slice(0, 30)
        .toLowerCase();
}

/** "05/03/2008" → "2008-03-05"; null se incompleta ou se o dia não existe */
export function dataParaIso(texto) {
    const [, d, m, a] = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(texto ?? '') ?? [];
    if (!a) return null;
    const data = new Date(Number(a), Number(m) - 1, Number(d));
    const existe = data.getFullYear() === Number(a) && data.getMonth() === Number(m) - 1 && data.getDate() === Number(d);
    return existe ? `${a}-${m}-${d}` : null;
}

/** "2008-03-05" → "05/03/2008" */
export const isoParaData = (iso) => (iso ? iso.split('-').reverse().join('/') : '');

/** Aplica a máscara enquanto a pessoa digita, sem jogar o cursor para o fim */
export function mascarar(input, mascara) {
    input.addEventListener('input', () => {
        const formatado = mascara(input.value);
        if (formatado === input.value) return;
        const uteis = (s) => s.replace(/[^\w.]/g, '').length;
        const antes = uteis(input.value.slice(0, input.selectionStart));
        const noFim = input.selectionStart === input.value.length;
        input.value = formatado;
        let pos = formatado.length;
        if (!noFim) {
            pos = 0;
            while (pos < formatado.length && uteis(formatado.slice(0, pos)) < antes) pos += 1;
        }
        input.setSelectionRange(pos, pos);
    });
}

/** Link de conversa no WhatsApp, com o 55 do Brasil quando falta; null sem número */
export function linkWhatsapp(numero, mensagem) {
    const zap = (numero || '').replace(/\D/g, '');
    if (!zap) return null;
    return `https://wa.me/${zap.length > 11 ? zap : `55${zap}`}${mensagem ? `?text=${encodeURIComponent(mensagem)}` : ''}`;
}
