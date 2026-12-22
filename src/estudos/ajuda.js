// Botão "?" ao lado do título: abre de novo o tutorial da tela (src/estudos/apresentacao.js).
// O clique é tratado no main.js, porque as telas são redesenhadas várias vezes.

/** Título da tela com o "?"; passo: por qual tela da liderança o tutorial começa */
export const tituloComAjuda = (titulo, tutorial, passo = '') => `
            <div class="e-titulo-ajuda">
                <h1 class="titulo">${titulo}</h1>
                <button class="e-ajuda" type="button" data-tutorial="${tutorial}" data-passo="${passo}" aria-label="Ver o tutorial" title="Ver o tutorial" aria-haspopup="dialog"><span aria-hidden="true">?</span></button>
            </div>`;
