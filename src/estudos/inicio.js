// Início do MAG Hub: a leitura de hoje, a sequência, o caderno e o próximo encontro.
// Cada bloco diz uma coisa só; os números do plano ficam na página do plano.
import { proximoMag } from '../encontro.js';
import { tituloComAjuda } from './ajuda.js';
import { avisar } from './avisos.js';
import { totalItens } from './conteudo/index.js';
import { botaoLembrete } from './lembrete.js';
import { convitePerfil } from './perfil.js';
import { calcularSequencia, semanaDe, MAX_RECUPERAR } from './sequencia.js';

const DIA_MS = 86400000;
const SEMANA = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
const contarDias = (n) => `${n} ${n === 1 ? 'dia' : 'dias'}`;

export function telaInicio(estudos, ctx) {
    const { app, esc, estado, ligarLembrete } = ctx;
    const primeiroNome = (estado.usuario?.name || '').split(' ')[0];
    const plano = estudos.find((e) => e.tipo === 'plano-leitura' && totalItens(e) > 0);
    const caderno = estudos.find((e) => e.tipo === 'caderno');
    app.innerHTML = `
        <section class="e-topo-pagina col">
            <span class="tag">Início</span>
            ${tituloComAjuda(`Olá${primeiroNome ? `, <span class="o">${esc(primeiroNome)}</span>` : ''}`, 'hub')}
            <p class="lead">${saudacao(plano, ctx)}</p>
        </section>
        ${estado.perfilCarregado ? convitePerfil(estado.perfil) : ''}
        <div class="i-grade">
            ${plano ? leitura(plano, ctx) + sequencia(plano, ctx) : ''}
            ${caderno ? cartaoCaderno(caderno, ctx) : ''}
            ${cartaoMag()}
            ${plano?.versiculo ? `
            <blockquote class="e-versiculo i-versiculo">
                <p>“${esc(plano.versiculo.texto)}”</p>
                <cite>${esc(plano.versiculo.referencia)}</cite>
            </blockquote>` : ''}
        </div>`;
    app.querySelectorAll('[data-marcar]').forEach((el) =>
        el.addEventListener('click', () => marcar(plano, el.dataset.marcar, () => telaInicio(estudos, ctx), ctx))
    );
    if (plano) ligarLembrete(plano);
}

/** Marca o dia e oferece desfazer: aqui a leitura marcada dá lugar à próxima e some da tela */
async function marcar(plano, dia, render, { app, alternar, leituras }) {
    const tela = location.hash;
    if (!(await alternar(plano, dia, true, render)) || location.hash !== tela) return;
    const texto = document.createElement('p');
    texto.innerHTML = leituras(plano.dias[dia - 1]);
    const fechar = avisar(`${texto.textContent} marcado como lido.`, {
        tipo: 'ok',
        chave: 'desfazer',
        some: true,
        acao: {
            rotulo: 'Desfazer',
            fazer: () => {
                alternar(plano, dia, false, render);
                app.querySelector(`[data-marcar="${dia}"]`)?.focus({ preventScroll: true });
            },
        },
    });
    window.addEventListener('hashchange', fechar, { once: true });
}

/** Quantos dias faltam para o plano começar */
function faltamDias(plano, { dataDoDia }) {
    const agora = new Date();
    return Math.round((dataDoDia(plano, 1) - new Date(agora.getFullYear(), agora.getMonth(), agora.getDate())) / DIA_MS);
}

function saudacao(plano, ctx) {
    if (!plano) return 'Escolha um estudo para começar.';
    const hoje = ctx.diaDeHoje(plano);
    if (hoje === 0) return 'Que tal já se preparar para o plano de leitura?';
    if (ctx.concluidos(plano.slug).has(String(hoje))) return 'Leitura de hoje feita. Bom demais!';
    return 'Sua leitura de hoje está esperando por você.';
}

function leitura(plano, ctx) {
    const { esc, diaDeHoje, dataDoDia, rotuloData, proximoPendente, leituras, concluidos } = ctx;
    const total = totalItens(plano);
    const hoje = diaDeHoje(plano);
    const leuHoje = concluidos(plano.slug).has(String(hoje));
    const destaque = hoje === 0 || leuHoje ? proximoPendente(plano) : plano.dias[hoje - 1];
    const data = destaque && dataDoDia(plano, destaque.dia);
    let rotulo = 'Leitura de hoje';
    if (hoje === 0) rotulo = destaque?.dia === 1 ? 'Primeira leitura' : 'Próxima leitura';
    else if (leuHoje) rotulo = 'Próxima leitura';

    const faltam = hoje === 0 ? faltamDias(plano, ctx) : 0;
    const [antes, numero, depois] = !destaque
        ? ['Você leu', total, 'dias']
        : hoje === 0
          ? [faltam === 1 ? 'Falta' : 'Faltam', faltam, faltam === 1 ? 'dia para' : 'dias para']
          : ['Dia', destaque.dia, `de ${total}`];
    return `
            <section class="card destaque i-leitura">
                <div class="i-leitura-txt">
                    <span class="rot">${destaque ? `${rotulo}${data ? ` · ${rotuloData(data)}` : ''}` : 'Plano concluído'}</span>
                    <h2 class="grande e-passagem">${destaque ? leituras(destaque) : 'Parabéns!'}</h2>
                    <div class="acoes">
                        ${destaque ? `<button class="btn" type="button" data-marcar="${destaque.dia}">Marcar como lido</button>` : ''}
                        <a class="btn borda" href="#/${esc(plano.slug)}">Ver o plano</a>
                    </div>
                </div>
                <p class="e-capa e-capa-plano i-dia">
                    <span class="e-capa-txt">${antes}</span>
                    <span class="e-capa-num">${numero}</span>
                    <span class="e-capa-txt">${depois}<br><b>${hoje === 0 ? 'começar' : 'com Jesus'}</b></span>
                </p>
            </section>`;
}

/** Sequência de dias, a semana em bolinhas e um convite leve para recuperar o que faltou */
function sequencia(plano, { diaDeHoje, dataDoDia, concluidos, leituras, rotuloData }) {
    const hoje = diaDeHoje(plano);
    if (hoje === 0) {
        return `
            <section class="card e-seq i-seq" aria-label="Lembrete">
                <h2 class="grande">Não perca o começo</h2>
                <p>O plano começa em ${rotuloData(dataDoDia(plano, 1))}. Deixe o lembrete pronto.</p>
                <div class="acoes">${botaoLembrete(plano)}</div>
            </section>`;
    }
    const feitos = concluidos(plano.slug);
    const seq = calcularSequencia(feitos, hoje);
    const semana = semanaDe(hoje)
        .filter((n) => n <= totalItens(plano))
        .map((n) => {
            const lido = feitos.has(String(n));
            const data = dataDoDia(plano, n);
            const cls = [lido && 'lido', n === hoje && 'hoje', !lido && n < hoje && 'perdido'].filter(Boolean).join(' ');
            const situacao = lido ? 'lido' : n < hoje ? 'não lido' : n === hoje ? 'hoje, ainda não lido' : 'ainda não chegou';
            return `
                    <li class="${cls}">
                        <span aria-hidden="true">${data ? SEMANA[data.getDay()] : n}</span><i aria-hidden="true"></i>
                        <span class="e-so-leitor">Dia ${n}: ${situacao}</span>
                    </li>`;
        })
        .join('');
    const recuperar = seq.faltam.length > 0 && seq.faltam.length <= MAX_RECUPERAR ? plano.dias[seq.faltam[0] - 1] : null;
    return `
            <section class="card e-seq i-seq" aria-label="Sua sequência">
                <p class="e-seq-num"><strong>${seq.dias}</strong> <span>${seq.dias === 1 ? 'dia seguido' : 'dias seguidos'}</span></p>
                <ul class="e-seq-semana">${semana}
                </ul>
                <p>${textoSequencia(seq, recuperar, leituras)}</p>
                <div class="acoes">
                    ${recuperar ? `<button class="btn" type="button" data-marcar="${recuperar.dia}">Já li ${leituras(recuperar)}</button>` : ''}
                    ${botaoLembrete(plano)}
                </div>
            </section>`;
}

function textoSequencia(seq, recuperar, leituras) {
    const n = seq.faltam.length;
    if (recuperar) {
        const falta = n === 1 ? 'Ficou 1 leitura para trás' : `Ficaram ${n} leituras para trás`;
        const ganho = seq.antes ? `voltar a ${contarDias(seq.recuperada)} seguidos` : 'ficar em dia';
        return `${falta}. ${n === 1 ? 'Leia' : `Leia ${n === 2 ? 'as duas' : 'todas'}, começando por`} <b>${leituras(recuperar)}</b> (dia ${recuperar.dia})${n === 1 ? '' : ','} para ${ganho}.`;
    }
    if (n) return 'Tudo bem! Siga pela leitura de hoje. As que ficaram para trás continuam no calendário do plano.';
    if (seq.leuHoje) return 'Leitura de hoje feita. Amanhã tem mais!';
    return seq.dias ? `Leia hoje para chegar a ${contarDias(seq.dias + 1)} seguidos.` : 'Leia hoje para começar sua sequência.';
}

function cartaoCaderno(caderno, { esc, concluidos }) {
    const feitos = concluidos(caderno.slug).size;
    const chamada = !feitos ? 'Relembre as ministrações' : feitos < totalItens(caderno) ? 'Continue o caderno' : 'Reveja o caderno';
    return `
            <a class="card e-estudo i-cartao i-caderno" data-temporada="${esc(caderno.temporada || '')}" href="#/${esc(caderno.slug)}">
                ${caderno.arte ? `<span class="e-capa e-capa-arte"><img src="${esc(caderno.arte)}" alt="${esc(caderno.titulo)}" width="900" height="707"></span>` : ''}
                <span class="rot">${esc(caderno.subtitulo)}</span>
                <h2 class="grande">${chamada} →</h2>
            </a>`;
}

function cartaoMag() {
    const data = proximoMag();
    const dois = (n) => String(n).padStart(2, '0');
    return `
            <section class="card i-cartao i-mag">
                <span class="rot">Próximo MAG</span>
                <h2 class="grande">${data ? `Sábado ${dois(data.getUTCDate())}/${dois(data.getUTCMonth() + 1)} · 18h` : 'Voltamos em fevereiro'}</h2>
                <p>${data ? 'CG Zona Sul, no Ipiranga' : 'Estamos em férias. A data vai aparecer aqui.'}</p>
            </section>`;
}
