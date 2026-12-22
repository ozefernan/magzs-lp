// Janela "Me lembrar todo dia": a pessoa escolhe a hora e adiciona ao calendário dela.
import { apontarCalendario, botoesCalendario, ehApple } from './calendario.js';
import { eventoLembrete, linkGoogle } from './lembrete-evento.js';

const HORA_PADRAO = '07:00';

/** Botão que abre a janela; some quando o plano já acabou */
export const botaoLembrete = (estudo, classe = '') =>
    eventoLembrete(estudo, HORA_PADRAO)
        ? `<button class="btn borda ${classe}" type="button" data-lembrete aria-haspopup="dialog">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9a6 6 0 0 1 12 0c0 6 2 7 2 7H4s2-1 2-7M10 20a2 2 0 0 0 4 0"/></svg>
            Me lembrar todo dia
        </button>`
        : '';

/** Liga a janela; chamar uma vez. Retorna { abrir(estudo), fechar } */
export function iniciarLembrete() {
    const janela = document.getElementById('janelaLembrete');
    const hora = janela.querySelector('input');
    let estudo = null;

    janela.querySelector('#lembreteBotoes').innerHTML = botoesCalendario();
    janela.querySelector('#notaGoogle').hidden = ehApple();

    const atualizar = () => {
        const ev = eventoLembrete(estudo, hora.value);
        apontarCalendario(janela, ev && {
            ics: `/api/lembrete?${new URLSearchParams({ estudo: estudo.slug, hora: hora.value })}`,
            google: linkGoogle(ev),
        });
    };

    hora.addEventListener('input', atualizar);
    janela.querySelector('[data-fechar]').addEventListener('click', () => janela.close());
    janela.addEventListener('click', (e) => {
        if (e.target === janela) janela.close();
    });

    return {
        abrir(novo) {
            estudo = novo;
            hora.value ||= HORA_PADRAO;
            atualizar();
            janela.showModal();
        },
        fechar: () => janela.close(),
    };
}
