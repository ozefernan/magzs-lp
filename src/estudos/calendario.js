// "Adicionar ao calendário": um botão só, que já vai para o calendário do aparelho.
// Embaixo fica um link para quem usa outro (ex.: Google Agenda no iPhone).

// o iPad se apresenta como Macintosh
export const ehApple = () => /iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent);

const link = (tipo, classe, texto) =>
    `<a class="${classe}" data-calendario="${tipo}" ${tipo === 'google' ? 'target="_blank" rel="noopener"' : ''}>${texto}</a>`;

export const botoesCalendario = () => {
    const [aqui, outro, texto] = ehApple()
        ? ['ics', 'google', 'Prefiro o Google Agenda']
        : ['google', 'ics', 'Uso outro calendário'];
    return link(aqui, 'btn cheio', 'Adicionar ao calendário') + link(outro, 'e-link-hoje k-outro', texto);
};

/** Aponta os links para o evento; sem evento, ficam desligados */
export function apontarCalendario(raiz, enderecos) {
    raiz.querySelectorAll('[data-calendario]').forEach((a) => {
        a.toggleAttribute('aria-disabled', !enderecos);
        if (enderecos) a.href = enderecos[a.dataset.calendario];
        else a.removeAttribute('href');
    });
}
