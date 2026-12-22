/**
 * S.O.M do Chamado • Caderno de anotações ministeriais do ACAMP 2K26
 * Seguir • Obedecer • Multiplicar
 *
 * Fonte: "caderno-acamp2k26.pdf" (enviado pelo Ozzy em 22/12/2026).
 * O texto é o do caderno, sem acréscimos. As interpretações dos preletores
 * ficam como anotações, como diz o próprio caderno.
 *
 * Cada seção com `marcar: true` conta no progresso (item = id da seção).
 * Campos de `perguntas` e `anotacao` ficam salvos na conta (estudos.anotacoes).
 * Não mude o `slug` nem os ids/campos depois de publicado.
 */

const SECOES = [
    {
        id: '1',
        num: '01',
        nome: 'Hudson',
        tema: 'O chamado e o discipulado de Eliseu',
        marcar: true,
        blocos: [
            {
                t: 'texto',
                titulo: 'A vocação de Eliseu',
                ref: '1 Reis 19:19–21',
                texto:
                    'Partiu, pois, Elias dali e achou a Eliseu, filho de Safate, que andava lavrando com doze juntas de bois adiante dele; ele estava com a duodécima. Elias passou por ele e lançou o seu manto sobre ele. Então, deixou este os bois, correu após Elias e disse: Deixa-me beijar a meu pai e a minha mãe e, então, te seguirei. Elias respondeu-lhe: Vai e volta; pois já sabes o que fiz contigo. Voltou Eliseu de seguir a Elias, tomou a junta de bois, e os imolou, e, com os aparelhos dos bois, cozeu as carnes, e as deu ao povo, e comeram. Então, se dispôs, e seguiu a Elias, e o servia.',
            },
            {
                t: 'pontos',
                itens: [
                    'Eliseu era um jovem rico, a julgar pelo que possuía.',
                    'Ele alimenta as pessoas com o que tinha, consagra tudo e deixa tudo para seguir Elias.',
                ],
            },
            {
                t: 'texto',
                titulo: 'Eliseu é sucessor de Elias',
                ref: '2 Reis 2:1–15',
                texto:
                    'Quando estava o SENHOR para tomar Elias ao céu por um redemoinho, Elias partiu de Gilgal em companhia de Eliseu. Disse Elias a Eliseu: Fica-te aqui, porque o SENHOR me enviou a Betel. Respondeu Eliseu: Tão certo como vive o SENHOR e vive a tua alma, não te deixarei. E, assim, desceram a Betel. Então, os discípulos dos profetas que estavam em Betel saíram ao encontro de Eliseu e lhe disseram: Sabes que o SENHOR, hoje, tomará o teu senhor, elevando-o por sobre a tua cabeça? Respondeu ele: Também eu o sei; calai-vos. Disse Elias a Eliseu: Fica-te aqui, porque o SENHOR me enviou a Jericó. Porém ele disse: Tão certo como vive o SENHOR e vive a tua alma, não te deixarei. E, assim, foram a Jericó. Então, os discípulos dos profetas que estavam em Jericó se chegaram a Eliseu e lhe disseram: Sabes que o SENHOR, hoje, tomará o teu senhor, elevando-o por sobre a tua cabeça? Respondeu ele: Também eu o sei; calai-vos. Disse-lhe, pois, Elias: Fica-te aqui, porque o SENHOR me enviou ao Jordão. Mas ele disse: Tão certo como vive o SENHOR e vive a tua alma, não te deixarei. E, assim, ambos foram juntos. Foram cinqüenta homens dos discípulos dos profetas e pararam a certa distância deles; eles ambos pararam junto ao Jordão. Então, Elias tomou o seu manto, enrolou-o e feriu as águas, as quais se dividiram para os dois lados; e passaram ambos em seco.',
            },
            {
                t: 'texto',
                titulo: 'Elias é elevado ao céu',
                texto:
                    'Havendo eles passado, Elias disse a Eliseu: Pede-me o que queres que eu te faça, antes que seja tomado de ti. Disse Eliseu: Peço-te que me toque por herança porção dobrada do teu espírito. Tornou-lhe Elias: Dura coisa pediste. Todavia, se me vires quando for tomado de ti, assim se te fará; porém, se não me vires, não se fará. Indo eles andando e falando, eis que um carro de fogo, com cavalos de fogo, os separou um do outro; e Elias subiu ao céu num redemoinho. O que vendo Eliseu, clamou: Meu pai, meu pai, carros de Israel e seus cavaleiros! E nunca mais o viu; e, tomando as suas vestes, rasgou-as em duas partes. Então, levantou o manto que Elias lhe deixara cair e, voltando-se, pôs-se à borda do Jordão. Tomou o manto que Elias lhe deixara cair, feriu as águas e disse: Onde está o SENHOR, Deus de Elias? Quando feriu ele as águas, elas se dividiram para um e outro lado, e Eliseu passou.',
            },
            {
                t: 'texto',
                titulo: 'Os discípulos dos profetas procuram Elias',
                texto:
                    'Vendo-o, pois, os discípulos dos profetas que estavam defronte, em Jericó, disseram: O espírito de Elias repousa sobre Eliseu. Vieram-lhe ao encontro e se prostraram diante dele em terra.',
            },
            { t: 'subtitulo', texto: 'Seguir' },
            {
                t: 'pontos',
                itens: [
                    'Eliseu rompeu todas as pontes que o ligavam ao passado. “A seara é grande, mas os ceifeiros são poucos”.',
                    'Ekballō: expulsar, lançar para fora. A mesma palavra é usada para expulsar demônios. Aplicação do preletor: sair a ponto de não retornar ao lugar anterior.',
                ],
            },
            { t: 'subtitulo', texto: 'Obedecer' },
            {
                t: 'texto',
                titulo: 'O custo do discipulado',
                ref: 'Lucas 14:25–27',
                texto:
                    'Uma grande multidão seguia Jesus, que se voltou para ela e disse: “Se alguém que me segue amar pai e mãe, esposa e filhos, irmãos e irmãs, e até mesmo a própria vida, mais que a mim, não pode ser meu discípulo. E, se não tomar sua cruz e me seguir, não pode ser meu discípulo”.',
            },
            {
                t: 'pontos',
                itens: [
                    'Nossas orações revelam se amamos mais a Jesus e seus projetos ou nossos sonhos e projetos pessoais.',
                    'Amar mais a Jesus que nossa própria família.',
                    'Amar a Jesus mais que a própria vida.',
                    'Tomar sua cruz e seguir.',
                    'Muitos na igreja transferem a responsabilidade pelo discipulado ao discipulador, assim como um aluno atribui ao professor toda a responsabilidade pelo aprendizado.',
                    'Exemplo positivo de Samuel em relação a Eli.',
                    'Segundo a interpretação apresentada, os discípulos de Jesus teriam sido rejeitados na escola dos rabinos e retornado ao trabalho com seus pais.',
                ],
            },
            { t: 'subtitulo', texto: 'Multiplicar' },
            {
                t: 'pontos',
                itens: [
                    'Eliseu foi conhecido como aquele que tinha o espírito de Elias: carregava a unção de seu discipulador.',
                    'Depois de sermos enviados, alcançamos a maturidade e a multiplicação.',
                    'Eliseu não havia feito nada extraordinário antes de Elias transferir a unção para ele.',
                    'Os discípulos de Jesus não haviam feito nada extraordinário antes de serem enviados.',
                    'A “capa” que Jesus lançou sobre os discípulos foi a pessoa do Espírito Santo.',
                ],
            },
            {
                t: 'texto',
                ref: '2 Timóteo 2:1–5',
                texto:
                    'Tu, pois, filho meu, fortifica-te na graça que está em Cristo Jesus. E o que de minha parte ouviste através de muitas testemunhas, isso mesmo transmite a homens fiéis e também idôneos para instruir a outros. Participa dos meus sofrimentos como bom soldado de Cristo Jesus. Nenhum soldado em serviço se envolve em negócios desta vida, porque o seu objetivo é satisfazer àquele que o arregimentou. Igualmente, o atleta não é coroado se não lutar segundo as normas.',
            },
            {
                t: 'pontos',
                itens: [
                    'Aquilo que Deus derramou sobre nós precisa ser compartilhado com outros.',
                    'Busque pessoas que tenham interesse e comprometimento com o crescimento.',
                    'A capa da responsabilidade foi lançada sobre nós. O que temos feito com o que Deus nos concedeu?',
                ],
            },
        ],
    },
    {
        id: '2',
        num: '02',
        nome: 'Guilherme Fernandes',
        tema: 'Os inegociáveis do chamado e o preço do sacrifício',
        marcar: true,
        blocos: [
            { t: 'frase', texto: 'Ser quebrado é melhor do que quebrar tudo.' },
            {
                t: 'texto',
                titulo: 'Saul vence os amonitas',
                ref: '1 Samuel 11:1–2',
                texto:
                    'Então, subiu Naás, amonita, e sitiou a Jabes-Gileade; e disseram todos os homens de Jabes a Naás: Faze aliança conosco, e te serviremos. Porém Naás, amonita, lhes respondeu: Farei aliança convosco sob a condição de vos serem vazados os olhos direitos, trazendo assim eu vergonha sobre todo o Israel.',
            },
            {
                t: 'pontos',
                itens: [
                    'Não existe algo mais maligno do que tentar apenas sobreviver no Reino de Deus.',
                    'Há igrejas, pastores e líderes que estão apenas sobrevivendo.',
                    'É muito melhor tentar fazer e fracassar, estando com Jesus, do que ter sucesso em algo sem a presença dele.',
                    'Não negocie aquilo que não pode ser negociado, segundo os valores de Deus.',
                    'O olho direito era o olho da guerra, o olho do ataque (interpretação apresentada).',
                    'A função da igreja, dada por Jesus, é atacar as portas do inferno.',
                    'Cuidado com a passividade. “Tira-me da passividade”.',
                    'O que era inegociável para Saul tornou-se negociável do meio para o fim de seu reinado.',
                    'Quem está na faixa dos 30 anos para cima está no ponto de ser muito usado por Deus.',
                    'Você tem a força de um adolescente e a experiência e maturidade de um jovem, a caminho da paternidade.',
                    'Não negocie seu olho direito!',
                    '“Eu nunca suportei ser um café com leite. Porém, hoje, em alguns momentos, comecei a gostar de ser um café com leite”.',
                    'Será que somos daqueles que o diabo nem tem interesse em retirar da igreja, por conta de sua frieza e passividade?',
                ],
            },
            {
                t: 'texto',
                titulo: 'Deus prova Abraão',
                ref: 'Gênesis 22:1–3',
                texto:
                    'Depois dessas coisas, pôs Deus Abraão à prova e lhe disse: Abraão! Este lhe respondeu: Eis-me aqui! Acrescentou Deus: Toma teu filho, teu único filho, Isaque, a quem amas, e vai-te à terra de Moriá; oferece-o ali em holocausto, sobre um dos montes, que eu te mostrarei. Levantou-se, pois, Abraão de madrugada e, tendo preparado o seu jumento, tomou consigo dois dos seus servos e a Isaque, seu filho; rachou lenha para o holocausto e foi para o lugar que Deus lhe havia indicado.',
            },
            {
                t: 'pontos',
                itens: [
                    'Abraão não abriu mão de cortar a própria lenha para oferecer o seu sacrifício.',
                    'O maior sacrifício na vida de Abraão foi na estação de sua maior maturidade.',
                    'Não serão meu pai nem meus filhos que cortarão a lenha do meu sacrifício.',
                    'Sem sacrifício não há fogo, sem fogo não há glória, sem glória não há satisfação.',
                    'Você não foi chamado para sobreviver, mas para resplandecer a glória de Deus por onde passar.',
                ],
            },
        ],
    },
    {
        id: '3',
        num: '03',
        nome: 'Reflexão e compromisso',
        tema: 'Questionário de avaliação do MAG',
        blocos: [
            {
                t: 'perguntas',
                nota: 'Suas respostas ficam salvas na sua conta e só você vê.',
                itens: [
                    { campo: 'deus-falou', pergunta: 'O que Deus falou com você hoje?' },
                    { campo: 'acoes', pergunta: 'Quais ações práticas você terá?' },
                    { campo: 'avalia-mag', pergunta: 'Como você avalia o MAG até aqui?' },
                    { campo: 'contribuir-2027', pergunta: 'O que você fará para contribuir a partir de 2027?' },
                ],
            },
        ],
    },
    {
        id: '4',
        num: '04',
        nome: 'Victor Dias',
        tema: 'O manual do jovem cristão',
        marcar: true,
        blocos: [
            { t: 'frase', texto: 'Nada mudará na sua vida enquanto você não tiver uma experiência pessoal com Jesus.' },
            {
                t: 'topicos',
                itens: [
                    'Seja atropelado por um trem',
                    'Submissão total a Cristo',
                    'Submissão sensível às autoridades',
                    'Ignore sua idade e foque na missão',
                    'Não despreze seu dom',
                    'Os cuidados',
                    'Salve-se primeiro',
                    'Salve o próximo',
                ],
            },
            { t: 'h', num: '01', texto: 'Seja atropelado por um trem' },
            {
                t: 'paragrafos',
                itens: [
                    'Você precisa ter um momento, um acontecimento em que Jesus transforme completamente sua vida. Se você está procurando na memória esse dia, é porque não o viveu.',
                    'Nossa vida cristã só tem início com esse encontro determinante e marcante para o resto de nossas vidas.',
                ],
            },
            { t: 'h', num: '02', texto: 'Submissão total a Cristo' },
            {
                t: 'paragrafos',
                itens: [
                    'A partir do momento em que fui “atropelado por um trem”, não há como não viver em submissão total a Cristo. Quem teve essa experiência não vive uma submissão seletiva, mas total. Não é interpretativa, mas total. A experiência com a morte e ressurreição de Cristo; a revelação de Cristo e seu projeto eterno.',
                    'Quando isso acontece no seu espírito, muda sua mente, alma, comportamento e fala.',
                ],
            },
            { t: 'h', num: '03', texto: 'Submissão sensível às autoridades', ref: 'Mateus 15:1–9' },
            {
                t: 'paragrafos',
                itens: [
                    'Os líderes instruíam o povo em algo que nem eles mesmos praticavam. Davam mandamentos por controle, insegurança e outros motivos.',
                    'Nunca transfira suas convicções e seu relacionamento com Deus para alguma autoridade. Busque sua própria experiência, convicção e discernimento para ouvir a voz e a direção de Deus.',
                    'Somos um corpo, uma família. Seu líder precisa de seu feedback. A submissão sensível traz crescimento para todo o corpo.',
                ],
            },
            {
                t: 'frase',
                texto: '“Como o ferro com o ferro se afia, assim, o homem, ao seu amigo”',
                ref: 'Pv. 27:17',
                extra: '“Como o ferro afia o ferro, um amigo afia o outro” — MSG',
            },
            { t: 'h', num: '04', texto: 'Ignore sua idade e foque na missão' },
            {
                t: 'texto',
                ref: '1 Timóteo 4:12–16 • MSG',
                texto:
                    'Transmita estas palavras, ensine todas estas coisas e não permita que ninguém o despreze pelo fato de você ser jovem. Ensine os cristãos com a vida: pela palavra, pelo procedimento, pelo amor, pela fé, pela integridade. Continue lendo as Escrituras, aconselhando, ensinando. Quanto ao dom especial do ministério concedido quando os líderes da igreja impuseram as mãos sobre você, mantenha-o puro e ativo. Cultive estas coisas. Mergulhe nelas. Todos perceberão quanto você amadureceu! Fique firme em seu caráter e em seu ensino. Não se desvie. Apenas fique firme. Você e seus ouvintes vão experimentar a salvação.',
            },
            {
                t: 'texto',
                ref: '1 Timóteo 4:12–16 • RA',
                texto:
                    'Ninguém despreze (desprezar, desdenhar, menosprezar, ter um baixo conceito de) a tua mocidade; pelo contrário, torna-te padrão dos fiéis, na palavra, no procedimento, no amor, na fé, na pureza. Até à minha chegada, aplica-te à leitura, à exortação, ao ensino. Não te faças negligente para com o dom que há em ti, o qual te foi concedido mediante profecia, com a imposição das mãos do presbitério. Medita estas coisas e nelas sê diligente, para que o teu progresso a todos seja manifesto. Tem cuidado de ti mesmo e da doutrina. Continua nestes deveres; porque, fazendo assim, salvarás tanto a ti mesmo como aos teus ouvintes.',
            },
            {
                t: 'paragrafos',
                itens: [
                    'Sua vida dentro de casa e nos ambientes em que vive será o espelho para onde as pessoas vão olhar.',
                    'Quem foi mais importante: Barnabé ou Paulo?',
                ],
            },
            { t: 'h', num: '05', texto: 'Não despreze seu dom' },
            {
                t: 'palavra',
                termo: 'Dom',
                original: 'Χάρισμα · charisma',
                defs: [
                    'Favor que alguém recebe sem qualquer mérito próprio.',
                    'Dom da graça divina.',
                    'Dom da fé, conhecimento, santidade, virtude.',
                    'Economia da graça divina, pela qual o perdão dos pecados e a salvação eterna são apontados aos pecadores em consideração aos méritos de Cristo conquistados pela fé.',
                    'Graça ou dons que denotam poderes extraordinários, que distinguem certos cristãos e os capacitam a servir à igreja de Cristo. A recepção desses dons se deve ao poder da graça divina que opera sobre suas almas pelo Espírito Santo.',
                ],
            },
            { t: 'h', num: '06', texto: 'Os cuidados' },
            {
                t: 'pontos',
                itens: [
                    'Cuidadoso no falar.',
                    'Cuidadoso nas ações.',
                    'Cuidadoso no amor.',
                    'Cuidadoso na fé.',
                    'Cuidadoso na busca da pureza em Cristo Jesus.',
                ],
            },
            { t: 'h', num: '07', texto: 'Salve-se primeiro' },
            { t: 'frase', texto: '“Tem cuidado de ti mesmo e da doutrina”', ref: 'RA' },
            { t: 'h', num: '08', texto: 'Salve o próximo' },
            {
                t: 'frase',
                texto: '“Continua nestes deveres; porque, fazendo assim, salvarás tanto a ti mesmo como aos teus ouvintes”.',
            },
            {
                t: 'frase',
                texto: '“Por ter conhecimento dos dons que o Senhor me confiou, todas as vezes que me chamarem para exercitá-los eu direi: sim”',
                ref: 'Victor Dias',
            },
            { t: 'paragrafos', itens: ['O meu sim salva a mim mesmo e aqueles que estão ao meu redor.'] },
        ],
    },
    {
        id: '5',
        num: '05',
        nome: 'Fechamento',
        tema: 'Conserva o que tens',
        marcar: true,
        blocos: [
            {
                t: 'frase',
                texto: '“Venho sem demora. Conserva o que tens, para que ninguém tome a tua coroa”',
                ref: 'Apocalipse 3:11',
            },
            {
                t: 'palavra',
                termo: 'Conservar',
                original: 'Κρατέω · krateō',
                defs: [
                    'Ter poder, ser poderoso; ser o chefe, ser mestre de, governar.',
                    'Ter a posse de; tornar-se mestre de, obter.',
                    'Segurar, pegar, apoderar-se.',
                    'Agarrar alguém a fim de mantê-lo sob domínio.',
                ],
            },
        ],
    },
    {
        id: 'notas',
        num: '✦',
        nome: 'Anotações pessoais',
        tema: 'O que mais marcou você no acamp',
        blocos: [{ t: 'anotacao', campo: 'anotacoes-pessoais', rotulo: 'Suas anotações' }],
    },
];

export default {
    slug: 'som-do-chamado-2026',
    titulo: 'S.O.M do Chamado',
    subtitulo: 'Caderno do ACAMP 2K26',
    lema: 'Seguir • Obedecer • Multiplicar',
    descricao:
        'As ministrações do acampamento para reler, refletir e anotar: Hudson, Guilherme Fernandes e Victor Dias.',
    tipo: 'caderno',
    temporada: 'som-do-chamado',
    arte: '/assets/img/estudos/som-do-chamado.webp',
    ficha: [
        { rot: 'Quando', valor: '04–06 DEZ 2026' },
        { rot: 'Onde', valor: 'Atibaia • SP' },
        { rot: 'Preletores', valor: 'Hudson Santos • Guilherme Fernandes • Victor Dias' },
    ],
    aviso:
        'Registro das ministrações, reflexões e compromissos. As interpretações dos preletores são preservadas como anotações, não como afirmações históricas verificadas.',
    secoes: SECOES,
};
