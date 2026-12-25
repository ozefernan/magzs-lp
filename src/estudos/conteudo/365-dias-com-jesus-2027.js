/**
 * 365 Dias com Jesus • Novo Testamento 2027
 * Conhecer • Obedecer • Multiplicar
 *
 * Plano da Comunidade da Graça Zona Sul: todo o Novo Testamento, em ordem
 * bíblica, de 1º de janeiro a 31 de dezembro de 2027 (uma leitura por dia).
 * Fonte: "Plano Leitura NT 2027.pdf" e "365 Dias com Jesus 2027.pdf".
 *
 * Cada dia é a posição na lista LEITURAS (dia 1 = 01/01/2027). Para dar um
 * título ou uma reflexão a um dia, use EXTRAS: { 1: { titulo: '...', reflexao: '...' } }.
 * Não mude o `slug` depois de publicado: o progresso fica salvo por slug + dia.
 */

const LEITURAS = [
    "Mt 1:1–25", "Mt 2:1–23", "Mt 3:1–17", "Mt 4:1–25", "Mt 5:1–16", "Mt 5:17–48",
    "Mt 6:1–18", "Mt 6:19–34", "Mt 7:1–29", "Mt 8:1–17", "Mt 8:18–34", "Mt 9:1–17",
    "Mt 9:18–38", "Mt 10:1–23", "Mt 10:24–42", "Mt 11:1–30", "Mt 12:1–21", "Mt 12:22–37",
    "Mt 12:38–50", "Mt 13:1–23", "Mt 13:24–43", "Mt 13:44–58", "Mt 14:1–21", "Mt 14:22–36",
    "Mt 15:1–20", "Mt 15:21–39", "Mt 16:1–28", "Mt 17:1–27", "Mt 18:1–35", "Mt 19:1–30",
    "Mt 20:1–34", "Mt 21:1–22", "Mt 21:23–46", "Mt 22:1–22", "Mt 22:23–46", "Mt 23:1–22",
    "Mt 23:23–39", "Mt 24:1–28", "Mt 24:29–51", "Mt 25:1–30", "Mt 25:31–46", "Mt 26:1–25",
    "Mt 26:26–46", "Mt 26:47–56", "Mt 26:57–75", "Mt 27:1–26", "Mt 27:27–44", "Mt 27:45–56",
    "Mt 27:57–66", "Mt 28:1–20", "Mc 1:1–20", "Mc 1:21–45", "Mc 2:1–28", "Mc 3:1–35",
    "Mc 4:1–20", "Mc 4:21–41", "Mc 5:1–20", "Mc 5:21–43", "Mc 6:1–29", "Mc 6:30–44",
    "Mc 6:45–56", "Mc 7:1–23", "Mc 7:24–37", "Mc 8:1–21", "Mc 8:22–38", "Mc 9:1–29",
    "Mc 9:30–50", "Mc 10:1–31", "Mc 10:32–52", "Mc 11:1–33", "Mc 12:1–27", "Mc 12:28–44",
    "Mc 13:1–23", "Mc 13:24–37", "Mc 14:1–26", "Mc 14:27–42", "Mc 14:43–52", "Mc 14:53–72",
    "Mc 15:1–20", "Mc 15:21–41", "Mc 15:42–47", "Mc 16:1–20", "Lc 1:1–25", "Lc 1:26–56",
    "Lc 1:57–80", "Lc 2:1–20", "Lc 2:21–40", "Lc 2:41–52", "Lc 3:1–22", "Lc 3:23–38",
    "Lc 4:1–30", "Lc 4:31–44", "Lc 5:1–16", "Lc 5:17–39", "Lc 6:1–19", "Lc 6:20–36",
    "Lc 6:37–49", "Lc 7:1–23", "Lc 7:24–50", "Lc 8:1–21", "Lc 8:22–39", "Lc 8:40–56",
    "Lc 9:1–17", "Lc 9:18–36", "Lc 9:37–62", "Lc 10:1–24", "Lc 10:25–42", "Lc 11:1–28",
    "Lc 11:29–54", "Lc 12:1–21", "Lc 12:22–48", "Lc 12:49–59", "Lc 13:1–35", "Lc 14:1–24",
    "Lc 14:25–35", "Lc 15:1–32", "Lc 16:1–31", "Lc 17:1–37", "Lc 18:1–17", "Lc 18:18–43",
    "Lc 19:1–27", "Lc 19:28–48", "Lc 20:1–26", "Lc 20:27–47", "Lc 21:1–19", "Lc 21:20–38",
    "Lc 22:1–23", "Lc 22:24–46", "Lc 22:47–62", "Lc 22:63–71", "Lc 23:1–25", "Lc 23:26–43",
    "Lc 23:44–56", "Lc 24:1–12", "Lc 24:13–35", "Lc 24:36–53", "Jo 1:1–18", "Jo 1:19–34",
    "Jo 1:35–51", "Jo 2:1–25", "Jo 3:1–36", "Jo 4:1–26", "Jo 4:27–42", "Jo 4:43–54",
    "Jo 5:1–18", "Jo 5:19–47", "Jo 6:1–21", "Jo 6:22–40", "Jo 6:41–59", "Jo 6:60–71",
    "Jo 7:1–24", "Jo 7:25–53", "Jo 8:1–30", "Jo 8:31–59", "Jo 9:1–23", "Jo 9:24–41",
    "Jo 10:1–21", "Jo 10:22–42", "Jo 11:1–27", "Jo 11:28–44", "Jo 11:45–57", "Jo 12:1–26",
    "Jo 12:27–50", "Jo 13:1–20", "Jo 13:21–38", "Jo 14:1–31", "Jo 15:1–27", "Jo 16:1–33",
    "Jo 17:1–26", "Jo 18:1–27", "Jo 18:28–40", "Jo 19:1–24", "Jo 19:25–42", "Jo 20:1–31",
    "Jo 21:1–25", "At 1:1–26", "At 2:1–21", "At 2:22–47", "At 3:1–26", "At 4:1–22",
    "At 4:23–37", "At 5:1–16", "At 5:17–42", "At 6:1–15", "At 7:1–29", "At 7:30–43",
    "At 7:44–60", "At 8:1–25", "At 8:26–40", "At 9:1–19", "At 9:20–43", "At 10:1–23",
    "At 10:24–48", "At 11:1–30", "At 12:1–25", "At 13:1–25", "At 13:26–52", "At 14:1–28",
    "At 15:1–21", "At 15:22–41", "At 16:1–15", "At 16:16–40", "At 17:1–34", "At 18:1–28",
    "At 19:1–20", "At 19:21–41", "At 20:1–16", "At 20:17–38", "At 21:1–40", "At 22:1–30",
    "At 23:1–35", "At 24:1–27", "At 25:1–27", "At 26:1–32", "At 27:1–26", "At 27:27–44",
    "At 28:1–31", "Rm 1:1–32", "Rm 2:1–29", "Rm 3:1–31", "Rm 4:1–25", "Rm 5:1–21",
    "Rm 6:1–23", "Rm 7:1–25", "Rm 8:1–17", "Rm 8:18–39", "Rm 9:1–33", "Rm 10:1–21",
    "Rm 11:1–24", "Rm 11:25–36", "Rm 12:1–21", "Rm 13:1–14", "Rm 14:1–23", "Rm 15:1–33",
    "Rm 16:1–27", "1Co 1:1–31", "1Co 2:1–16", "1Co 3:1–23", "1Co 4:1–21", "1Co 5:1–13",
    "1Co 6:1–20", "1Co 7:1–24", "1Co 7:25–40", "1Co 8:1–13", "1Co 9:1–27", "1Co 10:1–33",
    "1Co 11:1–34", "1Co 12:1–31", "1Co 13:1–13", "1Co 14:1–40", "1Co 15:1–34", "1Co 15:35–58",
    "1Co 16:1–24", "2Co 1:1–24", "2Co 2:1–17", "2Co 3:1–18", "2Co 4:1–18", "2Co 5:1–21",
    "2Co 6:1–18", "2Co 7:1–16", "2Co 8:1–24", "2Co 9:1–15", "2Co 10:1–18", "2Co 11:1–33",
    "2Co 12:1–21", "2Co 13:1–14", "Gl 1:1–24", "Gl 2:1–21", "Gl 3:1–29", "Gl 4:1–31",
    "Gl 5:1–26", "Gl 6:1–18", "Ef 1:1–23", "Ef 2:1–22", "Ef 3:1–21", "Ef 4:1–32",
    "Ef 5:1–33", "Ef 6:1–24", "Fp 1:1–30", "Fp 2:1–30", "Fp 3:1–21", "Fp 4:1–23",
    "Cl 1:1–29", "Cl 2:1–23", "Cl 3:1–25", "Cl 4:1–18", "1Ts 1:1–10", "1Ts 2:1–20",
    "1Ts 3:1–13", "1Ts 4:1–18", "1Ts 5:1–28", "2Ts 1:1–12", "2Ts 2:1–17", "2Ts 3:1–18",
    "1Tm 1:1–20", "1Tm 2:1–15", "1Tm 3:1–16", "1Tm 4:1–16", "1Tm 5:1–25", "1Tm 6:1–21",
    "2Tm 1:1–18", "2Tm 2:1–26", "2Tm 3:1–17", "2Tm 4:1–22", "Tt 1:1–16", "Tt 2:1–15",
    "Tt 3:1–15", "Fm 1:1–25", "Hb 1:1–14", "Hb 2:1–18", "Hb 3:1–19", "Hb 4:1–16",
    "Hb 5:1–14", "Hb 6:1–20", "Hb 7:1–28", "Hb 8:1–13", "Hb 9:1–28", "Hb 10:1–39",
    "Hb 11:1–22", "Hb 11:23–40", "Hb 12:1–29", "Hb 13:1–25", "Tg 1:1–27", "Tg 2:1–26",
    "Tg 3:1–18", "Tg 4:1–17", "Tg 5:1–20", "1Pe 1:1–25", "1Pe 2:1–25", "1Pe 3:1–22",
    "1Pe 4:1–19", "1Pe 5:1–14", "2Pe 1:1–21", "2Pe 2:1–22", "2Pe 3:1–18", "1Jo 1:1–10",
    "1Jo 2:1–29", "1Jo 3:1–24", "1Jo 4:1–21", "1Jo 5:1–21", "2Jo 1:1–13", "3Jo 1:1–14",
    "Jd 1:1–25", "Ap 1:1–20", "Ap 2:1–29", "Ap 3:1–22", "Ap 4:1–11", "Ap 5:1–14",
    "Ap 6:1–17", "Ap 7:1–17", "Ap 8:1–13", "Ap 9:1–21", "Ap 10:1–11", "Ap 11:1–19",
    "Ap 12:1–17", "Ap 13:1–18", "Ap 14:1–20", "Ap 15:1–8", "Ap 16:1–21", "Ap 17:1–18",
    "Ap 18:1–24", "Ap 19:1–21", "Ap 20:1–15", "Ap 21:1–27", "Ap 22:1–21",
];

// Títulos e reflexões por dia (opcional), ex.: 1: { titulo: 'A chegada do Messias' }
const EXTRAS = {};

export default {
    slug: '365-dias-com-jesus-2027',
    titulo: '365 Dias com Jesus',
    subtitulo: 'Novo Testamento 2027',
    lema: 'Conhecer • Obedecer • Multiplicar',
    descricao:
        'Uma jornada de leitura de todo o Novo Testamento, um trecho por dia, de 1º de janeiro a 31 de dezembro de 2027.',
    tipo: 'plano-leitura',
    // Plano com data fixa: o "dia de hoje" é o mesmo para todo mundo.
    inicio: '2027-01-01',
    metodo: {
        nome: 'Método LOMA',
        resumo: 'Quatro passos em cerca de 15 minutos.',
        passos: [
            { letra: 'L', nome: 'Leitura', minutos: 5, pergunta: 'O que o texto diz?' },
            { letra: 'O', nome: 'Observação', minutos: 3, pergunta: 'O que Deus está me ensinando?' },
            { letra: 'M', nome: 'Meditação', minutos: 4, pergunta: 'O que essa verdade confronta em mim?' },
            { letra: 'A', nome: 'Aplicação', minutos: 3, pergunta: 'O que preciso praticar hoje?' },
        ],
        discipulado: [
            { nome: 'Revelação', pergunta: 'O que aprendi hoje sobre Deus?' },
            { nome: 'Transformação', pergunta: 'O que precisa mudar em minha vida?' },
            { nome: 'Multiplicação', pergunta: 'Com quem posso compartilhar o que aprendi?' },
        ],
    },
    // Aparece só no Início do MAG Hub, não na tela do plano.
    versiculo: {
        texto: 'Tornai-vos, pois, praticantes da palavra e não somente ouvintes, enganando-vos a vós mesmos.',
        referencia: 'Tiago 1:22',
    },
    dias: LEITURAS.map((ref, i) => ({ dia: i + 1, leituras: [ref], ...EXTRAS[i + 1] })),
};
