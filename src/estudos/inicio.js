// Início do MAG Hub: o mural, a leitura de hoje, o caderno e o próximo encontro.
// Cada bloco diz uma coisa só; a sequência e os números do plano ficam na página do plano.
import { proximoMag } from '../encontro.js';
import { tituloComAjuda } from './ajuda.js';
import { avisar } from './avisos.js';
import { totalItens } from './conteudo/index.js';
import { blocoMural, mostrarFotos, noMural } from './mural.js';
import { convitePerfil } from './perfil.js';

const DIA_MS = 86400000;
const contarDias = (n) => `${n} ${n === 1 ? 'dia' : 'dias'}`;

export function telaInicio(estudos, ctx) {
    const { app, esc, estado, api } = ctx;
    const primeiroNome = (estado.usuario?.name || '').split(' ')[0];
    const plano = estudos.find((e) => e.tipo === 'plano-leitura' && totalItens(e) > 0);
    const caderno = estudos.find((e) => e.tipo === 'caderno');
    const avisos = noMural(estado.avisos);
    const convite = estado.perfilCarregado ? convitePerfil(estado.perfil) : '';
    // no celular, o primeiro bloco começa atrás do menu e do "Olá"; o convite do cadastro ficaria por cima dele
    const classes = [avisos.length ? '' : 'i-sem-mural', convite ? '' : 'i-desde-o-topo'].filter(Boolean).join(' ');
    app.innerHTML = `
        <section class="e-topo-pagina col">
            <span class="tag">Início</span>
            ${tituloComAjuda(`Olá${primeiroNome ? `, <span class="o">${esc(primeiroNome)}</span>` : ''}`, 'hub')}
            <p class="lead">${avisos.length ? 'Veja o que está rolando no MAG.' : saudacao(plano, ctx)}</p>
        </section>
        ${convite}
        <div class="i-grade ${classes}">
            ${blocoMural(avisos, esc, estado.muralVisto)}
            ${plano ? leitura(plano, ctx) : ''}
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
    mostrarFotos(app, avisos, api);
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
    const { esc, diaDeHoje, proximoPendente, leituras, concluidos } = ctx;
    const total = totalItens(plano);
    const hoje = diaDeHoje(plano);
    const leuHoje = concluidos(plano.slug).has(String(hoje));
    const destaque = hoje === 0 || leuHoje ? proximoPendente(plano) : plano.dias[hoje - 1];
    let rotulo = 'Leitura de hoje';
    if (hoje === 0) rotulo = destaque?.dia === 1 ? 'Primeira leitura' : 'Próxima leitura';
    else if (leuHoje) rotulo = 'Próxima leitura';

    const faltam = hoje === 0 ? faltamDias(plano, ctx) : 0;
    const situacao = !destaque
        ? `Você leu os ${total} dias. Que a Palavra continue marcando a sua vida.`
        : hoje === 0
          ? `O plano começa em ${contarDias(faltam)}.`
          : `Dia ${destaque.dia} dos ${esc(plano.titulo)}.`;
    return `
            <section class="card i-cartao i-leitura">
                <span class="rot">${destaque ? rotulo : 'Plano concluído'}</span>
                <h2 class="grande">${destaque ? leituras(destaque) : 'Parabéns!'}</h2>
                <p>${situacao}</p>
                <div class="acoes">
                    ${destaque ? `<button class="btn branco pequeno" type="button" data-marcar="${destaque.dia}">Marcar como lido</button>` : ''}
                    <a class="btn borda pequeno" href="#/${esc(plano.slug)}">Ver o plano</a>
                </div>
            </section>`;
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
