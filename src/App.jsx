```react
import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Shield, LayoutDashboard, BookOpen, Timer, Sparkles, RotateCcw,
  Menu, X, CheckCircle2, XCircle, ChevronLeft,
  Target, AlertTriangle, Clock, Send, Plus, Trash2,
  Edit3, Save, BookMarked, Check, Loader2, ArrowRight, RefreshCw,
  GraduationCap, Users, Calendar, MessageSquare, Bike, Play, Pause,
  GitBranch, Download, Upload, Network
} from 'lucide-react';
import { initializeApp } from 'firebase/app';
import {
  getAuth, signInAnonymously, signInWithCustomToken, onAuthStateChanged
} from 'firebase/auth';
import {
  getFirestore, doc, setDoc, onSnapshot
} from 'firebase/firestore';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, CartesianGrid
} from 'recharts';

// --- CONFIGURAÇÃO FIREBASE (COM FALLBACK SEGURO PARA LOCALSTORAGE) ---
let firebaseConfig = null;
try {
  if (typeof __firebase_config !== 'undefined' && __firebase_config) {
    firebaseConfig = typeof __firebase_config === 'string' ? JSON.parse(__firebase_config) : __firebase_config;
  }
} catch (err) {
  console.error('Erro ao ler __firebase_config:', err);
  firebaseConfig = null;
}

let app = null;
let auth = null;
let db = null;
try {
  if (firebaseConfig && firebaseConfig.apiKey) {
    app = initializeApp(firebaseConfig);
    auth = getAuth(app);
    db = getFirestore(app);
  }
} catch (err) {
  console.error('Erro ao inicializar Firebase:', err);
  app = null;
  auth = null;
  db = null;
}

const appId = typeof __app_id !== 'undefined' && __app_id ? __app_id : 'pmba-mentoria-app';
const LOCAL_STORAGE_KEY = 'guardiao_bahia_pmba_v2';
const PMBA_EMBLEM_SOURCES = ['/1000246912_2.png', '1000246912_2.png', '/1000246912.png'];

// Brasão fiel à imagem enviada (SVG embutido + tentativa de imagem externa)
function PmbaEmblemSvg() {
  const waves = Array.from({ length: 24 }, (_, i) => {
    const angle = (i * 360) / 24;
    return (
      <circle
        key={i}
        cx="50"
        cy="50"
        r="41"
        fill="none"
        stroke="#64748b"
        strokeWidth="4.2"
        strokeDasharray="6.8 4.4"
        transform={`rotate(${angle} 50 50)`}
      />
    );
  });

  const stars = Array.from({ length: 18 }, (_, i) => {
    const rad = ((i * 360) / 18 - 90) * (Math.PI / 180);
    const x = 50 + 31.5 * Math.cos(rad);
    const y = 50 + 31.5 * Math.sin(rad);
    return <circle key={i} cx={x} cy={y} r="1.45" fill="#ffffff" />;
  });

  return (
    <svg viewBox="0 0 100 100" className="w-full h-full select-none" aria-hidden="true">
      <defs>
        <path id="pmbaArcTop" d="M 10,54 A 40,40 0 1,1 90,54" />
      </defs>
      <circle cx="50" cy="50" r="49" fill="#f8fafc" />
      <text fill="#0f294a" fontSize="6.7" fontWeight="800" letterSpacing="0.8">
        <textPath href="#pmbaArcTop" startOffset="50%" textAnchor="middle">
          POLÍCIA MILITAR DA BAHIA
        </textPath>
      </text>
      <g transform="translate(0, 4)">
        {waves}
        <circle cx="50" cy="50" r="35" fill="#0f294a" stroke="#78350f" strokeWidth="1.2" />
        {stars}
        <circle cx="50" cy="50" r="27" fill="#b91c1c" stroke="#ffffff" strokeWidth="1.3" />
        {/* Espada cruzada ao fundo */}
        <path d="M50 28 L52.2 33 L51.4 71 L48.6 71 L47.8 33 Z" fill="#e2e8f0" />
        <rect x="42" y="61" width="16" height="2.6" rx="1" fill="#cbd5e1" />
        {/* Escudo central */}
        <path
          d="M39 38 H61 V51 C61 58.5 55.5 63.5 50 66.5 C44.5 63.5 39 58.5 39 51 Z"
          fill="#cbd5e1"
          stroke="#475569"
          strokeWidth="1.4"
        />
        <path d="M44 42 H56 V54 H44 Z" fill="none" stroke="#334155" strokeWidth="1.2" />
        <path d="M48 42 V54 M52 42 V54 M44 48 H56" stroke="#334155" strokeWidth="1" />
      </g>
    </svg>
  );
}

// Emblema fiel ao brasão da Polícia Militar da Bahia
function PmbBadge({ className = 'w-11 h-11', rounded = 'rounded-xl' }) {
  const [srcIndex, setSrcIndex] = useState(0);
  const currentSrc = PMBA_EMBLEM_SOURCES[srcIndex] || null;

  return (
    <div
      className={`${className} ${rounded} bg-[#f8fafc] border border-[#f59e0b]/80 shadow-md flex items-center justify-center flex-shrink-0 relative overflow-hidden`}
      aria-label="Polícia Militar da Bahia"
    >
      <PmbaEmblemSvg />
      {currentSrc && (
        <img
          src={currentSrc}
          alt="Brasão da Polícia Militar da Bahia"
          onError={() => setSrcIndex(prev => prev + 1)}
          className="absolute inset-0 w-full h-full object-cover scale-150 select-none pointer-events-none"
        />
      )}
    </div>
  );
}

const SUBJECTS = [
  {
    id: 'portugues',
    group: 'Conhecimentos Gerais',
    weight: 10,
    name: 'Língua Portuguesa',
    topics: [
      'Compreensão e interpretação de textos',
      'Tipologia textual e gêneros textuais',
      'Ortografia oficial',
      'Acentuação gráfica',
      'Classes de palavras',
      'Uso do sinal indicativo de crase',
      'Sintaxe da oração e do período',
      'Sintaxe e Concordância',
      'Crase e Regência',
      'Pontuação',
      'Concordância nominal e verbal',
      'Regência nominal e verbal',
      'Significação das palavras'
    ]
  },
  {
    id: 'matematica',
    group: 'Conhecimentos Gerais',
    weight: 8,
    name: 'Matemática',
    aliases: ['rlm'],
    topics: [
      'Porcentagem',
      'Razão e Proporção',
      'Equivalência e Negação',
      'Lógica Proposicional',
      'Conjuntos numéricos: Naturais, Inteiros, Racionais, Reais e Complexos',
      'Álgebra, polinômios, equações e inequações',
      'Funções: 1º grau, 2º grau, modular, exponencial e logarítmica',
      'Sistemas lineares, Matrizes e Determinantes',
      'Análise Combinatória e Probabilidade',
      'Geometria plana, espacial e analítica',
      'Trigonometria'
    ]
  },
  {
    id: 'hist_br',
    group: 'Conhecimentos Gerais',
    weight: 8,
    name: 'História do Brasil',
    aliases: ['hist_ba'],
    topics: [
      'Descobrimento do Brasil (1500)',
      'Brasil Colônia (1530–1815)',
      'Independência do Brasil (1822)',
      'Primeiro e Segundo Reinados',
      'Primeira República e Revolução de 1930',
      'Era Vargas',
      'História da Bahia',
      'Independência da Bahia (2 de Julho)',
      'Revolta de Canudos',
      'Revolta dos Malês',
      'Conjuração Baiana',
      'Sabinada'
    ]
  },
  {
    id: 'geografia',
    group: 'Conhecimentos Gerais',
    weight: 8,
    name: 'Geografia do Brasil',
    topics: [
      'Relevo brasileiro',
      'Urbanização e população',
      'Matriz energética brasileira',
      'Problemas Ambientais',
      'Clima e mudanças climáticas',
      'Geografia da Bahia'
    ]
  },
  {
    id: 'atualidades',
    group: 'Conhecimentos Gerais',
    weight: 8,
    name: 'Atualidades',
    topics: [
      'Segurança Pública no Brasil',
      'Sociedade e Economia',
      'Meio Ambiente e Sustentabilidade',
      'Bahia Contemporânea',
      'Tecnologia e Cibersegurança'
    ]
  },
  {
    id: 'informatica',
    group: 'Conhecimentos Gerais',
    weight: 8,
    name: 'Informática',
    topics: [
      'Office e LibreOffice',
      'Windows 7, Windows 10 e Linux',
      'Atalhos de teclado, ícones e lixeira',
      'Internet, intranet e correio eletrônico',
      'Computação em nuvem'
    ]
  },
  {
    id: 'constitucional',
    group: 'Conhecimentos Específicos',
    weight: 5,
    name: 'Direito Constitucional',
    topics: [
      'Direitos Fundamentais (Art. 5º)',
      'Segurança Pública (Art. 144)',
      'Organização do Estado',
      'Administração Pública',
      'Remédios Constitucionais',
      'Constituição do Estado da Bahia'
    ]
  },
  {
    id: 'dh',
    group: 'Conhecimentos Específicos',
    weight: 5,
    name: 'Direitos Humanos',
    topics: [
      'Declaração Universal (DUDH)',
      'Uso Progressivo da Força',
      'Pacto de São José da Costa Rica',
      'PIDESC',
      'Declaração de Pequim'
    ]
  },
  {
    id: 'administrativo',
    group: 'Conhecimentos Específicos',
    weight: 5,
    name: 'Direito Administrativo',
    topics: [
      'Administração Pública',
      'Princípios fundamentais da administração pública',
      'Poderes e deveres dos administradores públicos',
      'Servidores públicos',
      'Estatuto dos Policiais Militares da Bahia (Lei 7.990/2001)'
    ]
  },
  {
    id: 'penal',
    group: 'Conhecimentos Específicos',
    weight: 5,
    name: 'Direito Penal',
    topics: [
      'Teoria do Crime',
      'Crimes contra a Adm. Pública',
      'Crimes contra a vida',
      'Crimes contra o patrimônio',
      'Corrupção ativa e passiva',
      'Lei de Tortura (Lei 9.455/1997)'
    ]
  },
  {
    id: 'igualdade',
    group: 'Conhecimentos Específicos',
    weight: 5,
    name: 'Igualdade Racial e de Gênero',
    topics: [
      'Estatuto da Igualdade Racial',
      'Lei Maria da Penha',
      'Crimes de Racismo e Injúria Racial',
      'Feminicídio e Medidas Protetivas'
    ]
  },
  {
    id: 'penal_militar',
    group: 'Conhecimentos Específicos',
    weight: 5,
    name: 'Direito Penal Militar',
    topics: [
      'Crimes Militares (Art. 9º CPM)',
      'Deserção e Insubmissão',
      'Hierarquia e Disciplina',
      'Abandono de Posto e Motim'
    ]
  }
];

// Normaliza IDs legados (ex.: 'rlm' -> 'matematica', 'hist_ba' -> 'hist_br')
function normalizeSubjectId(subjectId) {
  if (!subjectId) return 'portugues';
  if (subjectId === 'rlm') return 'matematica';
  if (subjectId === 'hist_ba') return 'hist_br';
  const match = SUBJECTS.find(s => s.id === subjectId || (s.aliases && s.aliases.includes(subjectId)));
  return match ? match.id : subjectId;
}

function getSubjectById(subjectId) {
  const normalized = normalizeSubjectId(subjectId);
  return SUBJECTS.find(s => s.id === normalized) || SUBJECTS[0];
}

const DEFAULT_EXAM_BOARD = 'FCC';

const INITIAL_FLASHCARDS = [
  {
    id: 'fc1',
    subjectId: 'constitucional',
    board: 'FCC',
    front: 'CF/88 — Art. 144, § 5º: Qual é a missão constitucional das Polícias Militares?',
    back: 'Polícia ostensiva e preservação da ordem pública (e forças auxiliares e reserva do Exército). Não confundir com polícia judiciária (Polícia Civil).',
    difficulty: 'medium'
  },
  {
    id: 'fc2',
    subjectId: 'constitucional',
    board: 'AOCP',
    front: 'CF/88 — Art. 5º, XI: Quando pode entrar na casa sem consentimento do morador?',
    back: 'A qualquer hora: flagrante delito, desastre ou prestar socorro. Apenas durante o dia: determinação judicial.',
    difficulty: 'hard'
  },
  {
    id: 'fc3',
    subjectId: 'penal',
    board: 'FCC',
    front: 'Diferença rápida: Peculato x Concussão x Corrupção Passiva',
    back: 'Peculato: apropria-se/desvia o que tem posse em razão do cargo. Concussão: EXIGE vantagem indevida. Corrupção passiva: SOLICITA, RECEBE ou aceita promessa.',
    difficulty: 'medium'
  },
  {
    id: 'fc4',
    subjectId: 'administrativo',
    board: 'IBFC',
    front: 'Princípio da Impessoalidade: o que ele proíbe na publicidade oficial?',
    back: 'Proíbe usar nomes, símbolos ou imagens que caracterizem promoção pessoal de autoridades ou servidores públicos.',
    difficulty: 'easy'
  },
  {
    id: 'fc5',
    subjectId: 'dh',
    board: 'IBFC',
    front: 'Pacto de São José da Costa Rica: o que diz sobre a pena de morte?',
    back: 'Não pode ser restabelecida nos Estados que a hajam abolido. Também não se aplica a menores de 18, maiores de 70 nem a gestantes.',
    difficulty: 'medium'
  },
  {
    id: 'fc6',
    subjectId: 'hist_br',
    board: 'FCC',
    front: '2 de Julho de 1823 — Independência da Bahia: qual foi o marco?',
    back: 'A expulsão definitiva das tropas portuguesas comandadas pelo General Madeira de Melo de Salvador.',
    difficulty: 'easy'
  },
  {
    id: 'fc7',
    subjectId: 'portugues',
    board: 'FCC',
    front: 'Concordância verbal: "Fazer" de tempo e "Haver" de existir',
    back: 'São impessoais: ficam sempre no singular (ex.: "Faz dois anos", "Houve muitas inscrições"). Já "existir" vai para o plural ("Devem existir").',
    difficulty: 'medium'
  },
  {
    id: 'fc8',
    subjectId: 'informatica',
    board: 'IBFC',
    front: 'Windows 10: atalho para bloquear a tela imediatamente',
    back: 'Tecla Windows + L (Lock). Dica: Windows + D mostra a área de trabalho.',
    difficulty: 'easy'
  }
];

const INITIAL_MIND_MAPS = [
  {
    id: 'mm1',
    subjectId: 'constitucional',
    board: 'FCC',
    title: 'Segurança Pública — Art. 144 CF/88',
    center: 'Art. 144 • Segurança Pública',
    branches: [
      {
        title: 'PMBA (§ 5º)',
        items: ['Polícia ostensiva', 'Preservação da ordem pública', 'Forças auxiliares e reserva do Exército']
      },
      {
        title: 'Polícia Civil (§ 4º)',
        items: ['Polícia judiciária', 'Apuração de infrações penais', 'Exceto crimes militares']
      },
      {
        title: 'Pegadinhas de Prova',
        items: ['Guarda Municipal não é órgão policial do caput', 'Competência estadual/DF']
      }
    ]
  },
  {
    id: 'mm2',
    subjectId: 'constitucional',
    board: 'AOCP',
    title: 'Inviolabilidade Domiciliar — Art. 5º, XI',
    center: 'A Casa é Asilo Inviolável',
    branches: [
      {
        title: 'Dia e Noite (Emergência)',
        items: ['Flagrante delito', 'Desastre', 'Prestar socorro']
      },
      {
        title: 'Apenas Durante o Dia',
        items: ['Determinação judicial', 'Ordem do MP NÃO autoriza']
      }
    ]
  },
  {
    id: 'mm3',
    subjectId: 'penal',
    board: 'FCC',
    title: 'Crimes contra a Administração Pública',
    center: 'Verbos-Chave no CP',
    branches: [
      {
        title: 'Peculato',
        items: ['Apropriar-se ou desviar', 'Posse/razão do cargo']
      },
      {
        title: 'Concussão',
        items: ['EXIGIR vantagem indevida', 'Crime formal']
      },
      {
        title: 'Corrupção Passiva',
        items: ['Solicitar, receber ou aceitar', 'Privilegiada: pedido/influência']
      }
    ]
  },
  {
    id: 'mm4',
    subjectId: 'hist_br',
    board: 'FCC',
    title: '2 de Julho de 1823 — Bahia',
    center: 'Independência da Bahia',
    branches: [
      {
        title: 'Marco Histórico',
        items: ['Expulsão das tropas portuguesas', 'General Madeira de Melo']
      },
      {
        title: 'Participação Popular',
        items: ['Caboclo e Cabocla', 'Consolidação da separação']
      }
    ]
  },
  {
    id: 'mm5',
    subjectId: 'portugues',
    board: 'FCC',
    title: 'Concordância Verbal — Pegadinhas',
    center: 'Verbos Impessoais & Casos',
    branches: [
      {
        title: 'Sempre no Singular',
        items: ['Fazer de tempo decorrido', 'Haver no sentido de existir']
      },
      {
        title: 'Plural Permitido',
        items: ['Existir (devem existir)', 'Mais de um + reciprocidade']
      }
    ]
  }
];

const INITIAL_QUESTIONS = [
  {
    id: 'q1', subjectId: 'portugues', topic: 'Sintaxe e Concordância', board: 'FCC',
    statement: 'Assinale a alternativa em que a concordância verbal está inteiramente de acordo com a norma-padrão da língua portuguesa:',
    options: [
      'Fazem dois anos que o último edital da PMBA foi publicado.',
      'Houveram muitas inscrições para o concurso público na Bahia.',
      'Mais de um candidato entregou a prova antes do horário permitido.',
      'A maioria dos soldados concordaram com o novo escalonamento.',
      'Deve existir cerca de duzentas vagas no próximo certame.'
    ],
    correctIndex: 2,
    explanation: 'Quando "mais de um" fala de cada pessoa individualmente, o verbo fica no singular ("entregou"). "Fazer" de tempo e "haver" de existir são impessoais (singular). "Existir" concorda no plural ("devem existir").',
    seedComments: [
      { id: 'seed_q1_1', author: 'Lucas (Aluno)', text: 'Sempre reviso "faz dois anos" e "devem existir" antes da prova.', date: '2026-12-10T10:00:00.000Z' }
    ]
  },
  {
    id: 'q2', subjectId: 'portugues', topic: 'Crase e Regência', board: 'FCC',
    statement: 'O uso do acento indicativo de crase é obrigatório na frase:',
    options: [
      'O policial dirigiu-se a pé até o posto de comando.',
      'O comando enviou o relatório a Vossa Excelência.',
      'A viatura chegou à uma hora da madrugada no local da ocorrência.',
      'Eles começaram a treinar desde cedo na academia.',
      'O suspeito recusou-se a responder as perguntas.'
    ],
    correctIndex: 2,
    explanation: 'Na locução indicativa de horas exatas ("à uma hora"), ocorre crase. Não ocorre antes de "pé" (masculino), "Vossa Excelência" ou verbo no infinitivo ("treinar").',
    seedComments: []
  },
  {
    id: 'q3', subjectId: 'matematica', topic: 'Porcentagem', board: 'FCC',
    statement: 'Em uma companhia da PMBA com 200 policiais, 35% foram designados para o policiamento ostensivo no centro de Salvador. Após um reforço, mais 10 policiais foram somados a essa equipe do centro. Qual o novo percentual aproximado de policiais no centro em relação ao total de 200?',
    options: ['38%', '40%', '42%', '45%', '50%'],
    correctIndex: 1,
    explanation: '35% de 200 = 70. Somando 10 = 80. 80 / 200 = 40%.',
    seedComments: []
  },
  {
    id: 'q4', subjectId: 'matematica', topic: 'Razão e Proporção', board: 'FCC',
    statement: 'Se uma viatura percorre 240 km utilizando 20 litros de combustível, quantos litros serão necessários para percorrer uma distância de 420 km, mantendo o mesmo consumo médio?',
    options: ['30 litros', '32 litros', '35 litros', '38 litros', '40 litros'],
    correctIndex: 2,
    explanation: 'Consumo = 240 / 20 = 12 km/L. Para 420 km: 420 / 12 = 35 litros.',
    seedComments: []
  },
  {
    id: 'q5', subjectId: 'matematica', topic: 'Equivalência e Negação', board: 'FCC',
    statement: 'A negação lógica da proposição "Se o candidato estuda com foco, então ele é aprovado na PMBA" é:',
    options: [
      'Se o candidato não estuda com foco, então ele não é aprovado na PMBA.',
      'O candidato estuda com foco e não é aprovado na PMBA.',
      'O candidato não estuda com foco ou é aprovado na PMBA.',
      'O candidato não estuda com foco e é aprovado na PMBA.',
      'Se o candidato é aprovado na PMBA, então ele estuda com foco.'
    ],
    correctIndex: 1,
    explanation: 'Regra do MANÉ: mantém a primeira e nega a segunda conectadas por "E".',
    seedComments: []
  },
  {
    id: 'q6', subjectId: 'constitucional', topic: 'Segurança Pública (Art. 144)', board: 'FCC',
    statement: 'De acordo com o Art. 144 da Constituição Federal de 1988, às polícias militares cabem:',
    options: [
      'As funções de polícia judiciária e a apuração de infrações penais.',
      'A polícia ostensiva e a preservação da ordem pública.',
      'A execução de atividades de defesa civil exclusivamente.',
      'O patrulhamento ostensivo das rodovias federais.',
      'A polícia marítima, aeroportuária e de fronteiras.'
    ],
    correctIndex: 1,
    explanation: 'Art. 144, § 5º: às polícias militares cabem a polícia ostensiva e a preservação da ordem pública.',
    seedComments: []
  },
  {
    id: 'q7', subjectId: 'constitucional', topic: 'Direitos Fundamentais (Art. 5º)', board: 'FCC',
    statement: 'Sobre a inviolabilidade domiciliar prevista no Art. 5º, XI, da CF/88, é correto afirmar que ninguém pode penetrar na casa sem consentimento do morador, SALVO:',
    options: [
      'Por determinação judicial, a qualquer hora do dia ou da noite.',
      'Em caso de flagrante delito ou desastre, apenas durante o dia.',
      'Para prestar socorro, exclusivamente com autorização policial.',
      'Em caso de flagrante delito, desastre ou para prestar socorro, a qualquer hora, ou, durante o dia, por determinação judicial.',
      'Por ordem do Ministério Público, a qualquer hora da noite.'
    ],
    correctIndex: 3,
    explanation: 'Flagrante, desastre ou socorro: dia e noite. Determinação judicial: apenas durante o dia.',
    seedComments: []
  },
  {
    id: 'q8', subjectId: 'penal', topic: 'Teoria do Crime', board: 'FCC',
    statement: 'No Código Penal Brasileiro, não há crime quando o agente pratica o fato em estado de necessidade, legítima defesa, em estrito cumprimento de dever legal ou no exercício regular de direito. Essas hipóteses são:',
    options: [
      'Causas de exclusão da culpabilidade.',
      'Causas de exclusão da ilicitude (antijuridicidade).',
      'Causas de extinção da punibilidade.',
      'Escusas absolutórias.',
      'Causas de diminuição de pena.'
    ],
    correctIndex: 1,
    explanation: 'São as excludentes de ilicitude previstas no Art. 23 do Código Penal.',
    seedComments: []
  },
  {
    id: 'q9', subjectId: 'dh', topic: 'Declaração Universal (DUDH)', board: 'FCC',
    statement: 'Segundo a Declaração Universal dos Direitos Humanos de 1948, todo ser humano acusado de um ato delituoso tem o direito de:',
    options: [
      'Ser julgado exclusivamente por tribunal militar.',
      'Ser presumido inocente até que a sua culpabilidade tenha sido provada de acordo com a lei, em julgamento público.',
      'Ficar incomunicável por até 30 dias durante a investigação.',
      'Ser obrigado a confessar os fatos diante da autoridade policial.',
      'Cumprir pena mesmo sem defesa técnica.'
    ],
    correctIndex: 1,
    explanation: 'Presunção de inocência em julgamento público com garantias de defesa.',
    seedComments: []
  },
  {
    id: 'q10', subjectId: 'hist_br', topic: 'Independência da Bahia (2 de Julho)', board: 'FCC',
    statement: 'A data de 2 de Julho de 1823 é celebrada como o marco da Independência da Bahia porque representou:',
    options: [
      'A chegada da Família Real Portuguesa a Salvador.',
      'A expulsão definitiva das tropas portuguesas comandadas pelo General Madeira de Melo da cidade de Salvador.',
      'A assinatura da Constituição Imperial no Palácio Rio Branco.',
      'O início da Revolta dos Malês no Recôncavo Baiano.',
      'A fundação da Polícia Militar da Bahia por Dom João VI.'
    ],
    correctIndex: 1,
    explanation: 'A consolidação da independência na Bahia ocorreu com a expulsão das tropas portuguesas de Salvador em 2 de julho de 1823.',
    seedComments: []
  }
];

const DEFAULT_SCHEDULE = {
  segunda: [
    { id: 's1', subject: 'Língua Portuguesa', task: '15 questões + Estudo Reverso', done: false },
    { id: 's2', subject: 'Direito Constitucional', task: 'Art. 5º e Art. 144 (10 questões)', done: false }
  ],
  terca: [
    { id: 's3', subject: 'Matemática', task: 'Porcentagem e Razão (10 questões)', done: false },
    { id: 's4', subject: 'Direito Penal', task: 'Teoria do Crime (10 questões)', done: false }
  ],
  quarta: [
    { id: 's5', subject: 'História do Brasil', task: 'Revoltas na Bahia (10 questões)', done: false },
    { id: 's6', subject: 'Direitos Humanos', task: 'DUDH e Uso da Força (10 questões)', done: false }
  ],
  quinta: [
    { id: 's7', subject: 'Geografia do Brasil', task: 'Biomas e Clima (10 questões)', done: false },
    { id: 's8', subject: 'Direito Administrativo', task: 'Princípios LIMPE (10 questões)', done: false }
  ],
  sexta: [
    { id: 's9', subject: 'Informática', task: 'Segurança e Redes (10 questões)', done: false },
    { id: 's10', subject: 'Direito Penal Militar', task: 'Art. 9º CPM (10 questões)', done: false }
  ],
  sabado: [
    { id: 's11', subject: 'Atualidades', task: 'Revisão + 15 questões', done: false },
    { id: 's12', subject: 'Simulado', task: 'Simulado de 20 a 40 questões', done: false }
  ],
  domingo: [
    { id: 's13', subject: 'Revisão Geral', task: 'Refazer questões erradas da semana', done: false }
  ]
};

const WEEK_DAYS = [
  { id: 'segunda', label: 'Segunda' },
  { id: 'terca', label: 'Terça' },
  { id: 'quarta', label: 'Quarta' },
  { id: 'quinta', label: 'Quinta' },
  { id: 'sexta', label: 'Sexta' },
  { id: 'sabado', label: 'Sábado' },
  { id: 'domingo', label: 'Domingo' }
];

const createEmptyStudent = (id, name) => ({
  id,
  name,
  answeredHistory: [],
  wrongQuestionIds: [],
  reviewTopics: [],
  notes: [],
  questionComments: {},
  customFlashcards: [],
  flashcardRatings: {},
  hiddenFlashcardIds: [],
  customMindMaps: [],
  hiddenMindMapIds: [],
  motodonSeconds: 0,
  motodonSessions: [],
  schedule: DEFAULT_SCHEDULE,
  chatHistory: [
    {
      role: 'model',
      text: `E aí, ${name.split(' ')[2] || name}, beleza? Sou o Professor Marcos. Se quiser tirar dúvida da PMBA, mandar uma questão ou pedir macete de banca, manda aí.`
    }
  ]
});

const getDefaultStudents = () => ({
  student1: createEmptyStudent('student1', 'SD PM GUILHERME'),
  student2: createEmptyStudent('student2', 'SD PM IASMIM')
});

function loadLocalBackup() {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && parsed.students) return parsed;
  } catch (err) {
    console.error('Erro ao ler backup local:', err);
  }
  return null;
}

function saveLocalBackup(payload) {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(payload));
  } catch (err) {
    try {
      const compactPayload = {
        students: payload.students,
        customQuestions: payload.customQuestions,
        activeStudentId: payload.activeStudentId
      };
      window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(compactPayload));
    } catch (innerErr) {
      console.error('Erro ao salvar backup local:', err, innerErr);
    }
  }
}

async function callGeminiAPI(prompt, systemInstruction = '', expectJson = false) {
  const apiKey = '';
  const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3-flash-preview:generateContent?key=${apiKey}`;

  const payload = {
    contents: [{ parts: [{ text: prompt }] }],
    ...(systemInstruction ? { systemInstruction: { parts: [{ text: systemInstruction }] } } : {}),
    ...(expectJson ? { generationConfig: { responseMimeType: 'application/json' } } : {})
  };

  let delay = 900;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = await response.json();
      const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
      if (text) return text;
      throw new Error('Resposta vazia');
    } catch (err) {
      if (attempt === 2) throw err;
      await new Promise(r => setTimeout(r, delay));
      delay *= 2;
    }
  }
}

const POMODORO_MODES = {
  focus: { label: 'Foco', seconds: 25 * 60 },
  shortBreak: { label: 'Pausa Curta', seconds: 5 * 60 },
  longBreak: { label: 'Pausa Longa', seconds: 50 * 60 }
};

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, message: error?.message || 'Erro inesperado na interface.' };
  }

  componentDidCatch(error, info) {
    console.error('Erro capturado pelo ErrorBoundary:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#0b1120] text-white flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-[#0f172a] border border-red-500/50 rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-2 text-red-400 font-bold">
              <AlertTriangle className="w-5 h-5" />
              <span>Falha ao renderizar o aplicativo</span>
            </div>
            <p className="text-sm text-slate-300">{this.state.message}</p>
            <button
              type="button"
              onClick={() => {
                try {
                  window.localStorage.removeItem(LOCAL_STORAGE_KEY);
                } catch (_) {}
                window.location.reload();
              }}
              className="w-full py-2.5 rounded-xl bg-[#f59e0b] text-[#0f172a] font-bold text-sm hover:bg-[#d97706]"
            >
              Limpar cache e recarregar
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function MentoriaApp() {
  const localBackup = useMemo(() => loadLocalBackup(), []);

  // --- AUTENTICAÇÃO E PERSISTÊNCIA ---
  const [user, setUser] = useState(null);
  const [loadingData, setLoadingData] = useState(Boolean(db && auth));
  const [saveStatus, setSaveStatus] = useState(db ? 'saved' : 'local');

  // --- PERFIS DOS 2 ALUNOS ---
  const [students, setStudents] = useState(() => {
    const defaults = getDefaultStudents();
    const saved = localBackup?.students;
    if (!saved) return defaults;
    return {
      student1: { ...defaults.student1, ...(saved.student1 || {}) },
      student2: { ...defaults.student2, ...(saved.student2 || {}) }
    };
  });
  const [activeStudentId, setActiveStudentId] = useState(() => localBackup?.activeStudentId || 'student1');

  // --- NAVEGAÇÃO ---
  const [activeTab, setActiveTab] = useState('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // --- QUESTÕES ---
  const [selectedSubject, setSelectedSubject] = useState(null);
  const [selectedTopic, setSelectedTopic] = useState(null);
  const [selectedBoard, setSelectedBoard] = useState('ALL');
  const [customQuestions, setCustomQuestions] = useState(() => localBackup?.customQuestions || []);
  const [currentQIndex, setCurrentQIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState(null);
  const [isAnswered, setIsAnswered] = useState(false);
  const [learningNote, setLearningNote] = useState('');
  const [generatingQuestion, setGeneratingQuestion] = useState(false);
  const [showCreateQuestionModal, setShowCreateQuestionModal] = useState(false);
  const [newQBoard, setNewQBoard] = useState('FCC');
  const [newQTopic, setNewQTopic] = useState('');
  const [newQStatement, setNewQStatement] = useState('');
  const [newQOptions, setNewQOptions] = useState(['', '', '', '', '']);
  const [newQCorrectIndex, setNewQCorrectIndex] = useState(0);
  const [newQExplanation, setNewQExplanation] = useState('');
  const [questionTab, setQuestionTab] = useState('explanation');
  const [commentText, setCommentText] = useState('');

  // --- FLASHCARDS ---
  const [fcSubjectFilter, setFcSubjectFilter] = useState('ALL');
  const [fcIndex, setFcIndex] = useState(0);
  const [fcFlipped, setFcFlipped] = useState(false);
  const [fcShowForm, setFcShowForm] = useState(false);
  const [fcFront, setFcFront] = useState('');
  const [fcBack, setFcBack] = useState('');
  const [fcSubjectId, setFcSubjectId] = useState('constitucional');
  const [fcBoard, setFcBoard] = useState('FCC');

  // --- MAPAS MENTAIS ---
  const [mmSubjectFilter, setMmSubjectFilter] = useState('ALL');
  const [mmSelectedId, setMmSelectedId] = useState(INITIAL_MIND_MAPS[0].id);
  const [mmShowForm, setMmShowForm] = useState(false);
  const [mmTitle, setMmTitle] = useState('');
  const [mmCenter, setMmCenter] = useState('');
  const [mmSubjectId, setMmSubjectId] = useState('constitucional');
  const [mmBoard, setMmBoard] = useState('FCC');
  const [mmBranchesText, setMmBranchesText] = useState('Conceito Base: item 1, item 2\nPegadinha de Banca: exceção principal');

  // --- PROFESSOR IA ---
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const chatEndRef = useRef(null);

  // --- REVISÃO ---
  const [reviewSubTab, setReviewSubTab] = useState('wrong');
  const [newNoteTitle, setNewNoteTitle] = useState('');
  const [newNoteSubject, setNewNoteSubject] = useState('constitucional');
  const [newNoteContent, setNewNoteContent] = useState('');
  const [editingNoteId, setEditingNoteId] = useState(null);
  const [newTopicSubject, setNewTopicSubject] = useState('hist_br');
  const [newTopicName, setNewTopicName] = useState('');

  // --- CRONOGRAMA & POMODORO ---
  const [selectedDay, setSelectedDay] = useState('segunda');
  const [newTaskSubject, setNewTaskSubject] = useState('Língua Portuguesa');
  const [newTaskText, setNewTaskText] = useState('');
  const [motodonRunning, setMotodonRunning] = useState(false);
  const [motodonSessionElapsed, setMotodonSessionElapsed] = useState(0);
  const [motodonManualMinutes, setMotodonManualMinutes] = useState('');

  const [pomodoroMode, setPomodoroMode] = useState('focus');
  const [pomodoroSecondsLeft, setPomodoroSecondsLeft] = useState(25 * 60);
  const [pomodoroRunning, setPomodoroRunning] = useState(false);
  const [pomodoroCycles, setPomodoroCycles] = useState(0);

  // --- TOAST ---
  const [toast, setToast] = useState(null);
  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  const activeStudent = students[activeStudentId] || students.student1 || getDefaultStudents().student1;

  const allQuestions = useMemo(
    () =>
      [...INITIAL_QUESTIONS, ...(Array.isArray(customQuestions) ? customQuestions : [])].map(q => ({
        ...q,
        subjectId: normalizeSubjectId(q.subjectId),
        board: q.board || DEFAULT_EXAM_BOARD
      })),
    [customQuestions]
  );

  const allFlashcards = useMemo(() => {
    const studentCards = Array.isArray(activeStudent.customFlashcards) ? activeStudent.customFlashcards : [];
    const ratings = activeStudent.flashcardRatings || {};
    const hiddenIds = new Set(Array.isArray(activeStudent.hiddenFlashcardIds) ? activeStudent.hiddenFlashcardIds : []);
    return [...studentCards, ...INITIAL_FLASHCARDS]
      .filter(card => !hiddenIds.has(card.id))
      .map(card => ({
        ...card,
        subjectId: normalizeSubjectId(card.subjectId),
        rating: ratings[card.id] || card.difficulty || 'medium'
      }));
  }, [activeStudent.customFlashcards, activeStudent.flashcardRatings, activeStudent.hiddenFlashcardIds]);

  const filteredFlashcards = useMemo(() => {
    if (fcSubjectFilter === 'ALL') return allFlashcards;
    return allFlashcards.filter(card => card.subjectId === fcSubjectFilter);
  }, [allFlashcards, fcSubjectFilter]);

  const currentFlashcard = filteredFlashcards[fcIndex] || null;

  const allMindMaps = useMemo(() => {
    const customMaps = Array.isArray(activeStudent.customMindMaps) ? activeStudent.customMindMaps : [];
    const hiddenIds = new Set(Array.isArray(activeStudent.hiddenMindMapIds) ? activeStudent.hiddenMindMapIds : []);
    return [...customMaps, ...INITIAL_MIND_MAPS]
      .filter(m => !hiddenIds.has(m.id))
      .map(m => ({ ...m, subjectId: normalizeSubjectId(m.subjectId) }));
  }, [activeStudent.customMindMaps, activeStudent.hiddenMindMapIds]);

  const filteredMindMaps = useMemo(() => {
    if (mmSubjectFilter === 'ALL') return allMindMaps;
    return allMindMaps.filter(m => m.subjectId === mmSubjectFilter);
  }, [allMindMaps, mmSubjectFilter]);

  const activeMindMap = useMemo(() => {
    return filteredMindMaps.find(m => m.id === mmSelectedId) || filteredMindMaps[0] || null;
  }, [filteredMindMaps, mmSelectedId]);

  // --- AUTH FIREBASE COM TIMEOUT DE SEGURANÇA ---
  useEffect(() => {
    if (!auth) {
      setLoadingData(false);
      return;
    }
    let cancelled = false;
    const safetyTimer = setTimeout(() => {
      if (!cancelled) setLoadingData(false);
    }, 3500);

    const initAuth = async () => {
      try {
        if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
          await signInWithCustomToken(auth, __initial_auth_token);
        } else {
          await signInAnonymously(auth);
        }
      } catch (e) {
        console.error('Erro auth:', e);
        if (!cancelled) setLoadingData(false);
      }
    };
    initAuth();

    const unsub = onAuthStateChanged(auth, (u) => {
      if (cancelled) return;
      setUser(u);
      if (!u) setLoadingData(false);
    });

    return () => {
      cancelled = true;
      clearTimeout(safetyTimer);
      unsub();
    };
  }, []);

  // --- SINCRONIZAÇÃO FIRESTORE ---
  useEffect(() => {
    if (!user || !db) return;
    const stateRef = doc(db, 'artifacts', appId, 'users', user.uid, 'mentoria_data', 'state_v1');
    const unsub = onSnapshot(stateRef, (snap) => {
      if (snap.exists()) {
        const data = snap.data();
        if (data.students) setStudents(data.students);
        if (data.customQuestions) setCustomQuestions(data.customQuestions);
        if (data.activeStudentId) setActiveStudentId(data.activeStudentId);
      }
      setLoadingData(false);
    }, (err) => {
      console.error('Erro Firestore:', err);
      setLoadingData(false);
    });
    return () => unsub();
  }, [user]);

  const persistState = async (nextStudents, nextCustomQs = customQuestions, nextActiveId = activeStudentId) => {
    setStudents(nextStudents);
    saveLocalBackup({
      students: nextStudents,
      customQuestions: nextCustomQs,
      activeStudentId: nextActiveId
    });
    if (!user || !db) {
      setSaveStatus('local');
      return;
    }
    setSaveStatus('saving');
    try {
      const stateRef = doc(db, 'artifacts', appId, 'users', user.uid, 'mentoria_data', 'state_v1');
      await setDoc(stateRef, {
        students: nextStudents,
        customQuestions: nextCustomQs,
        activeStudentId: nextActiveId,
        updatedAt: new Date().toISOString()
      });
      setSaveStatus('saved');
    } catch (e) {
      console.error('Erro ao salvar:', e);
      setSaveStatus('error');
    }
  };

  const updateActiveStudent = (updater) => {
    const updated = updater(activeStudent);
    const nextStudents = { ...students, [activeStudentId]: updated };
    persistState(nextStudents);
  };

  useEffect(() => {
    if (!motodonRunning) return;
    const timer = setInterval(() => setMotodonSessionElapsed(prev => prev + 1), 1000);
    return () => clearInterval(timer);
  }, [motodonRunning]);

  useEffect(() => {
    if (!pomodoroRunning) return;
    const timer = setInterval(() => {
      setPomodoroSecondsLeft(prev => {
        if (prev > 1) return prev - 1;
        setPomodoroRunning(false);
        if (pomodoroMode === 'focus') {
          const nextCycles = pomodoroCycles + 1;
          setPomodoroCycles(nextCycles);
          const nextMode = nextCycles % 4 === 0 ? 'longBreak' : 'shortBreak';
          setPomodoroMode(nextMode);
          showToast('Ciclo de foco concluído! Hora da pausa.');
          return POMODORO_MODES[nextMode].seconds;
        }
        setPomodoroMode('focus');
        showToast('Pausa encerrada! De volta ao foco.');
        return POMODORO_MODES.focus.seconds;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [pomodoroRunning, pomodoroMode, pomodoroCycles]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeStudent.chatHistory, chatLoading]);

  const metrics = useMemo(() => {
    const hist = activeStudent.answeredHistory || [];
    const total = hist.length;
    const correct = hist.filter(h => h.isCorrect).length;
    const wrong = total - correct;
    const percentage = total > 0 ? Math.round((correct / total) * 100) : 0;

    const bySubject = SUBJECTS.map(sub => {
      const subHist = hist.filter(h => normalizeSubjectId(h.subjectId) === sub.id);
      const subTotal = subHist.length;
      const subCorrect = subHist.filter(h => h.isCorrect).length;
      const subPct = subTotal > 0 ? Math.round((subCorrect / subTotal) * 100) : null;
      return { ...sub, total: subTotal, correct: subCorrect, wrong: subTotal - subCorrect, percentage: subPct };
    });

    const attentionSubjects = bySubject
      .filter(s => s.total > 0)
      .sort((a, b) => a.percentage - b.percentage)
      .slice(0, 3);

    return { total, correct, wrong, percentage, bySubject, attentionSubjects };
  }, [activeStudent.answeredHistory]);

  const formatTime = (secs) => {
    const m = Math.floor(secs / 60).toString().padStart(2, '0');
    const s = (secs % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  const formatHoursMinutes = (secs = 0) => {
    const totalMinutes = Math.floor(secs / 60);
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    if (hours > 0) return `${hours}h ${minutes}min`;
    return `${minutes}min`;
  };

  const handleSaveMotodonSession = (secondsToAdd, label = 'Cronômetro') => {
    const safeSecs = Math.max(0, Math.round(secondsToAdd));
    if (!safeSecs) return;
    updateActiveStudent(s => ({
      ...s,
      motodonSeconds: (s.motodonSeconds || 0) + safeSecs,
      motodonSessions: [
        { id: 'm_' + Date.now(), seconds: safeSecs, source: label, date: new Date().toISOString() },
        ...(s.motodonSessions || [])
      ].slice(0, 15)
    }));
    setMotodonRunning(false);
    setMotodonSessionElapsed(0);
    showToast(`Tempo registrado (+${formatHoursMinutes(safeSecs) || `${safeSecs}s`})!`);
  };

  const handleAddManualMotodon = (e) => {
    e?.preventDefault();
    const mins = Number(motodonManualMinutes);
    if (!Number.isFinite(mins) || mins <= 0) {
      showToast('Informe um tempo válido em minutos.', 'error');
      return;
    }
    handleSaveMotodonSession(mins * 60, 'Registro manual');
    setMotodonManualMinutes('');
  };

  const handleSelectPomodoroMode = (modeKey) => {
    setPomodoroRunning(false);
    setPomodoroMode(modeKey);
    setPomodoroSecondsLeft(POMODORO_MODES[modeKey].seconds);
  };

  const handleResetPomodoro = () => {
    setPomodoroRunning(false);
    setPomodoroSecondsLeft(POMODORO_MODES[pomodoroMode].seconds);
  };

  const filteredQuestions = useMemo(() => {
    if (!selectedSubject) return allQuestions;
    const normalizedSubId = normalizeSubjectId(selectedSubject.id);
    const bySubjectAndTopic = allQuestions.filter(q => {
      if (normalizeSubjectId(q.subjectId) !== normalizedSubId) return false;
      if (selectedTopic && q.topic !== selectedTopic) return false;
      return true;
    });
    if (selectedBoard === 'ALL') return bySubjectAndTopic;
    const byBoard = bySubjectAndTopic.filter(q => (q.board || DEFAULT_EXAM_BOARD) === selectedBoard);
    return byBoard.length > 0 ? byBoard : bySubjectAndTopic;
  }, [allQuestions, selectedSubject, selectedTopic, selectedBoard]);

  const currentQuestion = filteredQuestions[currentQIndex] || null;

  const currentComments = useMemo(() => {
    if (!currentQuestion) return [];
    const seeds = currentQuestion.seedComments || [];
    const userComments = activeStudent.questionComments?.[currentQuestion.id] || [];
    return [...userComments, ...seeds];
  }, [currentQuestion, activeStudent.questionComments]);

  const handleAnswerQuestion = () => {
    if (selectedOption === null || !currentQuestion) return;
    const normalizedSubId = normalizeSubjectId(currentQuestion.subjectId);
    const isCorrect = selectedOption === currentQuestion.correctIndex;
    setIsAnswered(true);
    setQuestionTab('explanation');

    const newEntry = {
      questionId: currentQuestion.id,
      subjectId: normalizedSubId,
      topic: currentQuestion.topic,
      selectedIndex: selectedOption,
      isCorrect,
      date: new Date().toISOString(),
      note: ''
    };

    updateActiveStudent(s => {
      const nextWrong = isCorrect
        ? (s.wrongQuestionIds || []).filter(id => id !== currentQuestion.id)
        : [...new Set([...(s.wrongQuestionIds || []), currentQuestion.id])];

      let nextTopics = [...(s.reviewTopics || [])];
      if (!isCorrect && !nextTopics.some(t => t.topic === currentQuestion.topic && !t.reviewed)) {
        nextTopics.unshift({
          id: 't_' + Date.now(),
          subjectId: normalizedSubId,
          topic: currentQuestion.topic,
          note: 'Marcado automaticamente após erro em questão.',
          reviewed: false,
          createdAt: new Date().toISOString()
        });
      }

      return {
        ...s,
        answeredHistory: [newEntry, ...(s.answeredHistory || [])],
        wrongQuestionIds: nextWrong,
        reviewTopics: nextTopics
      };
    });
  };

  const handleSaveLearningNote = () => {
    if (!learningNote.trim() || !currentQuestion) return;
    const normalizedSubId = normalizeSubjectId(currentQuestion.subjectId);
    const subName = getSubjectById(normalizedSubId).name;
    updateActiveStudent(s => ({
      ...s,
      notes: [{
        id: 'n_' + Date.now(),
        subjectId: normalizedSubId,
        title: `Estudo Reverso: ${currentQuestion.topic}`,
        content: `[${subName}] ${learningNote.trim()}`,
        updatedAt: new Date().toISOString()
      }, ...(s.notes || [])]
    }));
    setLearningNote('');
    showToast('Aprendizado salvo nas suas anotações!');
  };

  const handleAddComment = (e) => {
    e?.preventDefault();
    if (!commentText.trim() || !currentQuestion) return;
    const newComment = {
      id: 'c_' + Date.now(),
      author: activeStudent.name,
      text: commentText.trim(),
      date: new Date().toISOString()
    };
    updateActiveStudent(s => {
      const map = s.questionComments || {};
      const existing = map[currentQuestion.id] || [];
      return {
        ...s,
        questionComments: { ...map, [currentQuestion.id]: [newComment, ...existing] }
      };
    });
    setCommentText('');
    showToast('Comentário adicionado à questão!');
  };

  const handleGenerateQuestionAI = async (count = 1) => {
    if (!selectedSubject) return;
    setGeneratingQuestion(true);
    const batchCount = Math.max(1, Math.min(10, Number(count) || 1));
    const topicStr = selectedTopic || selectedSubject.topics[0];
    const targetBoard = selectedBoard === 'ALL' ? 'IBFC' : selectedBoard;
    try {
      const prompt = `Crie ${batchCount} questão(ões) inédita(s) de múltipla escolha (5 alternativas A-E) no estilo da banca ${targetBoard} para a PMBA.
Matéria: ${selectedSubject.name}. Assunto: ${topicStr}. Banca: ${targetBoard}.
Retorne APENAS JSON válido:
{
  "questions": [
    {
      "board": "${targetBoard}",
      "statement": "Enunciado...",
      "options": ["Alt A", "Alt B", "Alt C", "Alt D", "Alt E"],
      "correctIndex": 0,
      "explanation": "Explicação simples e direta."
    }
  ]
}`;
      const raw = await callGeminiAPI(prompt, `Elaborador PMBA banca ${targetBoard}.`, true);
      const parsed = JSON.parse(raw);
      const list = Array.isArray(parsed?.questions) ? parsed.questions : Array.isArray(parsed) ? parsed : [parsed];
      const newQuestions = list.filter(Boolean).map((item, idx) => ({
        id: 'ai_' + Date.now() + '_' + idx,
        subjectId: normalizeSubjectId(selectedSubject.id),
        topic: topicStr,
        board: item.board || targetBoard,
        statement: item.statement,
        options: Array.isArray(item.options) && item.options.length === 5
          ? item.options
          : ['Alternativa A', 'Alternativa B', 'Alternativa C', 'Alternativa D', 'Alternativa E'],
        correctIndex: Number.isInteger(item.correctIndex) ? item.correctIndex : 0,
        explanation: item.explanation || 'Explicação indisponível.'
      }));
      const nextCustom = [...customQuestions, ...newQuestions];
      setCustomQuestions(nextCustom);
      persistState(students, nextCustom, activeStudentId);
      setCurrentQIndex(filteredQuestions.length);
      setIsAnswered(false);
      setSelectedOption(null);
      showToast(`${newQuestions.length} questão(ões) gerada(s) pela IA!`);
    } catch (err) {
      console.error(err);
      const fallbackList = Array.from({ length: batchCount }).map((_, idx) => ({
        id: 'local_ai_' + Date.now() + '_' + idx,
        subjectId: normalizeSubjectId(selectedSubject.id),
        topic: topicStr,
        board: targetBoard,
        statement: `[${targetBoard} #${customQuestions.length + idx + 1}] Em ocorrência da PMBA sobre "${topicStr}", qual conduta está correta?`,
        options: [
          'Atuar conforme a lei, preservando direitos e a ordem pública',
          'Ignorar procedimento legal para encerrar mais rápido',
          'Aplicar sanção sem previsão normativa',
          'Omitir registro obrigatório da ocorrência',
          'Delegar responsabilidade indevida'
        ],
        correctIndex: 0,
        explanation: `A atuação policial deve sempre respeitar a legalidade e a finalidade pública exigida pela banca ${targetBoard}.`
      }));
      const nextCustom = [...customQuestions, ...fallbackList];
      setCustomQuestions(nextCustom);
      persistState(students, nextCustom, activeStudentId);
      showToast(`${fallbackList.length} questão(ões) adicionada(s) ao banco local!`);
    } finally {
      setGeneratingQuestion(false);
    }
  };

  const handleSaveManualQuestion = (e) => {
    e?.preventDefault();
    if (!selectedSubject) return;
    const cleanOptions = newQOptions.map(o => o.trim());
    if (!newQStatement.trim() || cleanOptions.some(o => !o)) {
      showToast('Preencha o enunciado e todas as 5 alternativas (A a E).', 'error');
      return;
    }
    const created = {
      id: 'manual_' + Date.now(),
      subjectId: normalizeSubjectId(selectedSubject.id),
      topic: (newQTopic || selectedTopic || selectedSubject.topics[0]).trim(),
      board: newQBoard,
      statement: newQStatement.trim(),
      options: cleanOptions,
      correctIndex: Number(newQCorrectIndex) || 0,
      explanation: newQExplanation.trim() || 'Gabarito registrado manualmente.'
    };
    const nextCustom = [...customQuestions, created];
    setCustomQuestions(nextCustom);
    persistState(students, nextCustom, activeStudentId);
    setNewQStatement('');
    setNewQOptions(['', '', '', '', '']);
    setNewQExplanation('');
    setShowCreateQuestionModal(false);
    showToast('Questão cadastrada no banco ilimitado!');
  };

  const handleExportQuestionsJSON = () => {
    try {
      const blob = new Blob([JSON.stringify(customQuestions, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'questoes-pmba-guardiao.json';
      a.click();
      URL.revokeObjectURL(url);
      showToast(`Exportadas ${customQuestions.length} questões customizadas!`);
    } catch (_) {
      showToast('Falha ao exportar questões.', 'error');
    }
  };

  const handleImportQuestionsJSON = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const parsed = JSON.parse(String(ev.target?.result || '[]'));
        const list = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.questions) ? parsed.questions : [];
        if (list.length === 0) {
          showToast('Arquivo JSON sem questões válidas.', 'error');
          return;
        }
        const normalized = list.map((q, i) => ({
          id: q.id || `imp_${Date.now()}_${i}`,
          subjectId: normalizeSubjectId(q.subjectId || selectedSubject?.id || 'portugues'),
          topic: q.topic || 'Geral',
          board: q.board || 'FCC',
          statement: q.statement || '',
          options: Array.isArray(q.options) && q.options.length === 5 ? q.options : ['', '', '', '', ''],
          correctIndex: Number.isInteger(q.correctIndex) ? q.correctIndex : 0,
          explanation: q.explanation || ''
        })).filter(q => q.statement.trim());
        const nextCustom = [...customQuestions, ...normalized];
        setCustomQuestions(nextCustom);
        persistState(students, nextCustom, activeStudentId);
        showToast(`${normalized.length} questões importadas com sucesso!`);
      } catch (_) {
        showToast('JSON inválido ao importar questões.', 'error');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleRateFlashcard = (rating) => {
    if (!currentFlashcard) return;
    updateActiveStudent(s => ({
      ...s,
      flashcardRatings: { ...(s.flashcardRatings || {}), [currentFlashcard.id]: rating }
    }));
    setFcFlipped(false);
    setFcIndex(prev => (filteredFlashcards.length > 0 ? (prev + 1) % filteredFlashcards.length : 0));
    const label = rating === 'easy' ? 'Fácil' : rating === 'medium' ? 'Médio' : 'Difícil';
    showToast(`Card marcado como ${label}.`);
  };

  const handleCreateFlashcard = (e) => {
    e?.preventDefault();
    if (!fcFront.trim() || !fcBack.trim()) {
      showToast('Preencha a frente e o verso do flashcard.', 'error');
      return;
    }
    const newCard = {
      id: 'fc_custom_' + Date.now(),
      subjectId: normalizeSubjectId(fcSubjectId),
      board: fcBoard,
      front: fcFront.trim(),
      back: fcBack.trim(),
      difficulty: 'medium'
    };
    updateActiveStudent(s => ({
      ...s,
      customFlashcards: [newCard, ...(s.customFlashcards || [])]
    }));
    setFcFront('');
    setFcBack('');
    setFcShowForm(false);
    setFcIndex(0);
    setFcFlipped(false);
    showToast('Flashcard criado com sucesso!');
  };

  const handleDeleteCustomFlashcard = (cardId) => {
    const isCustom = String(cardId).startsWith('fc_custom_');
    updateActiveStudent(s => ({
      ...s,
      customFlashcards: isCustom
        ? (s.customFlashcards || []).filter(c => c.id !== cardId)
        : (s.customFlashcards || []),
      hiddenFlashcardIds: isCustom
        ? (s.hiddenFlashcardIds || [])
        : [...new Set([...(s.hiddenFlashcardIds || []), cardId])]
    }));
    setFcIndex(0);
    setFcFlipped(false);
    showToast('Flashcard excluído.');
  };

  const handleCreateMindMap = (e) => {
    e?.preventDefault();
    if (!mmTitle.trim() || !mmCenter.trim()) {
      showToast('Preencha o título e o nó central do mapa mental.', 'error');
      return;
    }
    const parsedBranches = mmBranchesText
      .split('\n')
      .map(line => line.trim())
      .filter(Boolean)
      .map((line, idx) => {
        const [rawTitle, rawItems] = line.split(':');
        const items = (rawItems || '').split(',').map(i => i.trim()).filter(Boolean);
        return {
          title: (rawTitle || `Ramo ${idx + 1}`).trim(),
          items: items.length > 0 ? items : ['Revisar tópico na lei seca']
        };
      });

    const newMap = {
      id: 'mm_custom_' + Date.now(),
      subjectId: normalizeSubjectId(mmSubjectId),
      board: mmBoard,
      title: mmTitle.trim(),
      center: mmCenter.trim(),
      branches: parsedBranches.length > 0 ? parsedBranches : [{ title: 'Ponto Principal', items: ['Resumo rápido'] }]
    };

    updateActiveStudent(s => ({
      ...s,
      customMindMaps: [newMap, ...(s.customMindMaps || [])]
    }));
    setMmSelectedId(newMap.id);
    setMmTitle('');
    setMmCenter('');
    setMmShowForm(false);
    showToast('Mapa mental criado com sucesso!');
  };

  const handleDeleteMindMap = (mapId) => {
    const isCustom = String(mapId).startsWith('mm_custom_');
    const remainingMaps = allMindMaps.filter(m => m.id !== mapId);

    updateActiveStudent(s => ({
      ...s,
      customMindMaps: isCustom
        ? (s.customMindMaps || []).filter(m => m.id !== mapId)
        : (s.customMindMaps || []),
      hiddenMindMapIds: isCustom
        ? (s.hiddenMindMapIds || [])
        : [...new Set([...(s.hiddenMindMapIds || []), mapId])]
    }));

    if (mmSelectedId === mapId) {
      setMmSelectedId(remainingMaps[0]?.id || '');
    }
    showToast('Mapa mental excluído.');
  };

  const handleSendChat = async (e) => {
    e?.preventDefault();
    if (!chatInput.trim() || chatLoading) return;
    const userMsg = chatInput.trim();
    setChatInput('');

    const updatedChat = [...(activeStudent.chatHistory || []), { role: 'user', text: userMsg }];
    updateActiveStudent(s => ({ ...s, chatHistory: updatedChat }));
    setChatLoading(true);

    try {
      const boardInstruction = selectedBoard === 'ALL' ? 'FCC, AOCP e IBFC' : selectedBoard;
      const systemPrompt = `Você é o Professor Marcos, mentor do aluno ${activeStudent.name} para a PMBA (${boardInstruction}). Responda de forma clara, objetiva e com macetes de prova.`;
      const reply = await callGeminiAPI(userMsg, systemPrompt, false);
      updateActiveStudent(s => ({ ...s, chatHistory: [...updatedChat, { role: 'model', text: reply }] }));
    } catch (_) {
      const fallbackReply = `Sobre "${userMsg}" (${selectedBoard === 'ALL' ? 'FCC, AOCP e IBFC' : selectedBoard}): revise a letra da lei, destaque as exceções e resolva questões comentadas.`;
      updateActiveStudent(s => ({ ...s, chatHistory: [...updatedChat, { role: 'model', text: fallbackReply }] }));
    } finally {
      setChatLoading(false);
    }
  };

  const handleSaveNote = () => {
    if (!newNoteTitle.trim() || !newNoteContent.trim()) {
      showToast('Preencha o título e o conteúdo da anotação.', 'error');
      return;
    }
    const normalizedSubId = normalizeSubjectId(newNoteSubject);
    updateActiveStudent(s => {
      if (editingNoteId) {
        return {
          ...s,
          notes: (s.notes || []).map(n => n.id === editingNoteId
            ? { ...n, title: newNoteTitle.trim(), content: newNoteContent.trim(), subjectId: normalizedSubId, updatedAt: new Date().toISOString() }
            : n)
        };
      }
      return {
        ...s,
        notes: [{
          id: 'note_' + Date.now(),
          title: newNoteTitle.trim(),
          content: newNoteContent.trim(),
          subjectId: normalizedSubId,
          updatedAt: new Date().toISOString()
        }, ...(s.notes || [])]
      };
    });
    setNewNoteTitle('');
    setNewNoteContent('');
    setEditingNoteId(null);
    showToast(editingNoteId ? 'Anotação atualizada!' : 'Anotação salva!');
  };

  if (loadingData) {
    return (
      <div className="min-h-screen bg-[#0f172a] flex flex-col items-center justify-center text-white p-4">
        <Shield className="w-12 h-12 text-[#f59e0b] animate-pulse mb-4" />
        <h1 className="text-xl font-bold tracking-wide">Mentoria Guardião da Bahia</h1>
        <p className="text-slate-400 text-sm mt-1">Carregando dados dos alunos...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0b1120] text-slate-100 flex flex-col md:flex-row font-sans">
      {toast && (
        <div className={`fixed bottom-5 right-5 z-50 px-4 py-3 rounded-xl shadow-lg flex items-center gap-2 text-sm font-medium ${
          toast.type === 'error' ? 'bg-red-600 text-white' : 'bg-[#0f172a] text-white border border-[#f59e0b]/40'
        }`}>
          {toast.type === 'error' ? <AlertTriangle className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4 text-[#f59e0b]" />}
          {toast.msg}
        </div>
      )}

      {/* HEADER MOBILE */}
      <header className="md:hidden bg-[#0f172a] text-white px-4 py-3 flex items-center justify-between sticky top-0 z-30 shadow-md">
        <div className="flex items-center gap-2.5">
          <PmbBadge className="w-9 h-9" rounded="rounded-lg" />
          <span className="font-bold tracking-tight text-base leading-tight">Mentoria <span className="text-[#f59e0b]">Guardião da Bahia</span></span>
        </div>
        <button type="button" onClick={() => setMobileMenuOpen(!mobileMenuOpen)} className="p-2 rounded-lg hover:bg-slate-800">
          {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </header>

      {/* SIDEBAR */}
      <aside className={`${
        mobileMenuOpen ? 'fixed inset-0 z-40 flex' : 'hidden'
      } md:flex md:w-72 md:flex-col md:sticky md:top-0 md:h-screen bg-[#0f172a] text-white shadow-xl flex-shrink-0`}>
        <div className="flex flex-col w-72 h-full bg-[#0f172a]">
          <div className="p-5 border-b border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <PmbBadge className="w-11 h-11" rounded="rounded-xl" />
              <div>
                <h1 className="font-bold text-base leading-tight">Mentoria <span className="text-[#f59e0b]">Guardião da Bahia</span></h1>
                <span className="text-[11px] text-slate-400 uppercase tracking-wider">Rumo à Farda</span>
              </div>
            </div>
            <button type="button" onClick={() => setMobileMenuOpen(false)} className="md:hidden text-slate-400 hover:text-white">
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="p-4 border-b border-slate-800/80 bg-slate-900/50">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-1">
                <Users className="w-3.5 h-3.5 text-[#f59e0b]" /> Perfil Ativo
              </span>
            </div>

            <div className="grid grid-cols-1 gap-1.5">
              {['student1', 'student2'].map(id => {
                const st = students[id];
                const isActive = activeStudentId === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      setActiveStudentId(id);
                      persistState(students, customQuestions, id);
                    }}
                    className={`w-full text-left px-3 py-2 rounded-xl text-sm font-medium flex items-center gap-2.5 transition-all ${
                      isActive
                        ? 'bg-[#1e3a8a] text-white border border-[#f59e0b]/50 shadow-sm'
                        : 'bg-slate-800/40 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    <div className={`w-2 h-2 rounded-full ${isActive ? 'bg-[#f59e0b]' : 'bg-slate-600'}`} />
                    <span className="truncate">{st.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
            {[
              { id: 'dashboard', label: 'Painel do Aluno', icon: LayoutDashboard },
              { id: 'schedule', label: 'Cronograma', icon: Calendar },
              { id: 'subjects', label: 'Matérias e Questões', icon: BookOpen },
              { id: 'flashcards', label: 'Flashcards', icon: BookMarked },
              { id: 'mindmaps', label: 'Mapas Mentais', icon: GitBranch },
              { id: 'ai', label: 'Professor de IA', icon: Sparkles },
              { id: 'review', label: 'Área de Revisão', icon: RotateCcw }
            ].map(item => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => { setActiveTab(item.id); setMobileMenuOpen(false); }}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                    active
                      ? 'bg-gradient-to-r from-[#f59e0b] to-[#d97706] text-[#0f172a] font-bold shadow-md'
                      : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                  {item.id === 'review' && (activeStudent.wrongQuestionIds?.length || 0) > 0 && (
                    <span className={`ml-auto text-xs px-2 py-0.5 rounded-full ${active ? 'bg-[#0f172a] text-[#f59e0b]' : 'bg-red-500/20 text-red-400'}`}>
                      {activeStudent.wrongQuestionIds.length}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <div className="p-4 border-t border-slate-800 text-xs text-slate-400 flex items-center justify-between">
            <span>Sincronização</span>
            <span className={`flex items-center gap-1 font-medium ${
              saveStatus === 'saving' ? 'text-[#f59e0b]' : saveStatus === 'error' ? 'text-red-400' : 'text-emerald-400'
            }`}>
              <div className={`w-1.5 h-1.5 rounded-full ${
                saveStatus === 'saving' ? 'bg-[#f59e0b] animate-pulse' : saveStatus === 'error' ? 'bg-red-400' : 'bg-emerald-400'
              }`} />
              {saveStatus === 'saving' ? 'Salvando...' : saveStatus === 'error' ? 'Offline' : saveStatus === 'local' ? 'Salvo local' : 'Salvo na nuvem'}
            </span>
          </div>
        </div>
        <div className="flex-1 bg-black/50 md:hidden" onClick={() => setMobileMenuOpen(false)} />
      </aside>

      {/* CONTEÚDO PRINCIPAL */}
      <main className="flex-1 p-4 md:p-8 max-w-6xl mx-auto w-full">
        {/* 1. PAINEL DO ALUNO */}
        {activeTab === 'dashboard' && (
          <div className="space-y-6">
            <div className="bg-gradient-to-r from-[#020617] to-[#172554] border border-blue-900/50 rounded-2xl p-6 text-white shadow-md flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div className="flex items-center gap-4">
                <PmbBadge className="w-16 h-16" rounded="rounded-2xl" />
                <div>
                  <p className="text-[#f59e0b] text-xs font-bold uppercase tracking-wider mb-1">Polícia Militar da Bahia</p>
                  <h2 className="text-2xl md:text-3xl font-bold">
                    {activeStudentId === 'student2' ? 'Olá, Guerreira!' : 'Olá, Guerreiro!'}
                  </h2>
                  <p className="text-slate-300 text-sm mt-1">
                    {metrics.total === 0
                      ? 'AQUI A SUA APROVAÇÃO ESTA GARANTIDO!'
                      : 'Continue firme na preparação. A constância garante a farda.'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('subjects')}
                className="px-5 py-3 bg-[#f59e0b] hover:bg-[#d97706] text-[#0f172a] font-bold rounded-xl text-sm flex items-center gap-2 shadow-md transition-all self-start md:self-auto"
              >
                <BookOpen className="w-4 h-4" /> Resolver Questões
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-[#0f172a] rounded-2xl p-5 shadow-sm border border-blue-900/50">
                <div className="text-xs font-bold uppercase text-slate-400">Questões Resolvidas</div>
                <div className="text-2xl font-bold text-white mt-1">{metrics.total}</div>
                <div className="text-xs text-slate-400 mt-1">{metrics.percentage}% de aproveitamento</div>
              </div>
              <div className="bg-[#0f172a] rounded-2xl p-5 shadow-sm border border-blue-900/50">
                <div className="text-xs font-bold uppercase text-slate-400">Pomodoro</div>
                <div className="text-2xl font-bold text-[#f59e0b] mt-1">
                  {formatHoursMinutes((activeStudent.motodonSeconds || 0) + (motodonRunning ? motodonSessionElapsed : 0))}
                </div>
                <div className="text-xs text-slate-400 mt-1">
                  {motodonRunning ? 'Cronômetro em andamento' : 'Acumulado no perfil'}
                </div>
              </div>
              <div className="bg-[#0f172a] rounded-2xl p-5 shadow-sm border border-blue-900/50 flex flex-col justify-between">
                <div className="text-xs font-bold uppercase text-slate-400">Ação Rápida</div>
                <button
                  type="button"
                  onClick={() => setActiveTab('schedule')}
                  className="mt-2 px-4 py-2 rounded-xl bg-[#1e3a8a] text-[#f59e0b] text-xs font-bold flex items-center justify-center gap-2 hover:bg-blue-800"
                >
                  <Bike className="w-4 h-4" /> Abrir Pomodoro
                </button>
              </div>
            </div>

            <div className="bg-[#0f172a] rounded-2xl p-6 shadow-sm border border-blue-900/50">
              <div className="mb-4">
                <h3 className="font-bold text-white flex items-center gap-2">
                  <Target className="w-5 h-5 text-[#f59e0b]" /> Gráfico de Desempenho por Matéria
                </h3>
                <p className="text-xs text-slate-400">Percentual de acertos em cada disciplina já praticada</p>
              </div>
              {metrics.bySubject.filter(s => s.total > 0).length === 0 ? (
                <div className="text-center py-10 text-slate-400 text-sm bg-slate-900/60 rounded-xl border border-dashed border-blue-900/60">
                  Resolva algumas questões para visualizar seu gráfico de evolução por matéria.
                </div>
              ) : (
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={metrics.bySubject.filter(s => s.total > 0).map(s => ({
                        name: s.name.length > 14 ? s.name.slice(0, 12) + '...' : s.name,
                        fullName: s.name,
                        pct: s.percentage || 0,
                        acertos: s.correct,
                        total: s.total
                      }))}
                      margin={{ top: 10, right: 10, left: -20, bottom: 20 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#1e293b" />
                      <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#94a3b8' }} angle={-15} textAnchor="end" interval={0} />
                      <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#94a3b8' }} unit="%" />
                      <Tooltip
                        formatter={(value, _name, props) => [`${value}% (${props.payload.acertos}/${props.payload.total})`, props.payload.fullName]}
                        contentStyle={{ backgroundColor: '#020617', borderRadius: '12px', border: '1px solid #1e3a8a', color: '#f8fafc', fontSize: '12px' }}
                      />
                      <Bar dataKey="pct" radius={[6, 6, 0, 0]} maxBarSize={48}>
                        {metrics.bySubject.filter(s => s.total > 0).map((entry, index) => (
                          <Cell
                            key={`cell-${index}`}
                            fill={entry.percentage >= 80 ? '#10b981' : entry.percentage >= 60 ? '#f59e0b' : '#ef4444'}
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-[#0f172a] rounded-2xl p-6 shadow-sm border border-blue-900/50">
                <h3 className="font-bold text-white flex items-center gap-2 mb-4">
                  <AlertTriangle className="w-5 h-5 text-[#f59e0b]" /> Matérias que precisam de atenção
                </h3>
                {metrics.attentionSubjects.length === 0 ? (
                  <div className="text-center py-8 text-slate-400 text-sm">
                    <BookOpen className="w-8 h-8 mx-auto mb-2 opacity-40" />
                    Resolva questões para identificarmos seus pontos fracos automaticamente.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {metrics.attentionSubjects.map(sub => (
                      <div key={sub.id} className="p-3.5 rounded-xl bg-slate-900/70 border border-blue-900/40 flex items-center justify-between">
                        <div>
                          <div className="font-semibold text-sm text-white">{sub.name}</div>
                          <div className="text-xs text-slate-400">{sub.correct} acertos de {sub.total} questões</div>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className={`text-sm font-bold ${sub.percentage < 60 ? 'text-red-400' : 'text-[#f59e0b]'}`}>
                            {sub.percentage}%
                          </span>
                          <button
                            type="button"
                            onClick={() => { setSelectedSubject(sub); setSelectedTopic(null); setCurrentQIndex(0); setIsAnswered(false); setSelectedOption(null); setActiveTab('subjects'); }}
                            className="text-xs font-semibold text-blue-400 hover:underline"
                          >
                            Treinar
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="bg-[#0f172a] rounded-2xl p-6 shadow-sm border border-blue-900/50">
                <h3 className="font-bold text-white flex items-center gap-2 mb-4">
                  <Clock className="w-5 h-5 text-blue-400" /> Últimas atividades
                </h3>
                {(activeStudent.answeredHistory || []).length === 0 ? (
                  <div className="text-center py-8 text-slate-400 text-sm">
                    <Clock className="w-8 h-8 mx-auto mb-2 opacity-40" />
                    Nenhuma atividade registrada ainda.
                  </div>
                ) : (
                  <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
                    {activeStudent.answeredHistory.slice(0, 6).map((act, idx) => (
                      <div key={idx} className="flex items-center justify-between p-3 rounded-xl bg-slate-900/70 border border-blue-900/30 text-sm">
                        <div className="flex items-center gap-2.5">
                          {act.isCorrect
                            ? <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                            : <XCircle className="w-4 h-4 text-red-400 flex-shrink-0" />}
                          <div>
                            <div className="font-medium text-slate-100">{getSubjectById(act.subjectId).name}</div>
                            <div className="text-xs text-slate-400">{act.topic}</div>
                          </div>
                        </div>
                        <span className="text-xs text-slate-400">{new Date(act.date).toLocaleDateString('pt-BR')}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* 2. MATÉRIAS E QUESTÕES */}
        {activeTab === 'subjects' && (
          <div className="space-y-6">
            {!selectedSubject ? (
              <>
                <div>
                  <h2 className="text-2xl font-bold text-white">Matérias do Concurso PMBA</h2>
                  <p className="text-slate-400 text-sm">Escolha uma matéria para treinar, cadastrar questões ilimitadas ou gerar em lote.</p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {metrics.bySubject.map(sub => {
                    const count = allQuestions.filter(q => normalizeSubjectId(q.subjectId) === sub.id).length;
                    return (
                      <button
                        key={sub.id}
                        type="button"
                        onClick={() => { setSelectedSubject(sub); setSelectedTopic(null); setCurrentQIndex(0); setIsAnswered(false); setSelectedOption(null); setQuestionTab('explanation'); }}
                        className="text-left bg-[#0f172a] p-5 rounded-2xl border border-blue-900/50 shadow-sm hover:border-[#f59e0b] hover:shadow-md transition-all group"
                      >
                        <div className="flex items-center justify-between mb-3">
                          <div className="p-2.5 bg-slate-800 text-blue-300 group-hover:bg-[#f59e0b] group-hover:text-[#0f172a] rounded-xl transition-colors">
                            <BookOpen className="w-5 h-5" />
                          </div>
                          <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-slate-800 text-slate-300">
                            {count} questões
                          </span>
                        </div>
                        <h3 className="font-bold text-white mb-1">{sub.name}</h3>
                        <div className="text-xs text-slate-400">
                          {sub.total > 0 ? `Aproveitamento: ${sub.percentage}% (${sub.correct}/${sub.total})` : 'Ainda não praticada'}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </>
            ) : (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setSelectedSubject(null)}
                    className="flex items-center gap-1.5 text-sm font-semibold text-[#f59e0b] hover:underline"
                  >
                    <ChevronLeft className="w-4 h-4" /> Voltar para Matérias
                  </button>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setNewQTopic(selectedTopic || selectedSubject.topics[0] || '');
                        setNewQBoard(selectedBoard === 'ALL' ? 'FCC' : selectedBoard);
                        setShowCreateQuestionModal(prev => !prev);
                      }}
                      className="px-3.5 py-2 bg-[#1e3a8a] text-white rounded-xl text-xs font-bold flex items-center gap-1.5 hover:bg-blue-800"
                    >
                      <Plus className="w-4 h-4" /> Cadastrar Questão
                    </button>
                    <button
                      type="button"
                      onClick={() => handleGenerateQuestionAI(1)}
                      disabled={generatingQuestion}
                      className="px-3.5 py-2 bg-[#0f172a] border border-[#f59e0b]/50 text-[#f59e0b] rounded-xl text-xs font-bold flex items-center gap-1.5 hover:bg-slate-800 disabled:opacity-50"
                    >
                      {generatingQuestion ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                      Gerar +1 (IA)
                    </button>
                    <button
                      type="button"
                      onClick={() => handleGenerateQuestionAI(5)}
                      disabled={generatingQuestion}
                      className="px-3.5 py-2 bg-[#f59e0b] text-[#0f172a] rounded-xl text-xs font-bold flex items-center gap-1.5 hover:bg-[#d97706] disabled:opacity-50"
                    >
                      <Sparkles className="w-4 h-4" /> Gerar +5 (IA)
                    </button>
                    <button
                      type="button"
                      onClick={handleExportQuestionsJSON}
                      className="px-3 py-2 bg-[#0f172a] border border-blue-900/60 text-slate-200 rounded-xl text-xs font-bold hover:bg-slate-800 inline-flex items-center gap-1"
                    >
                      <Download className="w-3.5 h-3.5" /> Exportar ({customQuestions.length})
                    </button>
                    <label className="px-3 py-2 bg-[#0f172a] border border-blue-900/60 text-slate-200 rounded-xl text-xs font-bold hover:bg-slate-800 cursor-pointer inline-flex items-center gap-1">
                      <Upload className="w-3.5 h-3.5" /> Importar JSON
                      <input type="file" accept="application/json" onChange={handleImportQuestionsJSON} className="hidden" />
                    </label>
                  </div>
                </div>

                {showCreateQuestionModal && (
                  <form onSubmit={handleSaveManualQuestion} className="bg-[#0f172a] rounded-2xl p-5 border border-[#f59e0b]/50 space-y-3 text-white">
                    <div className="flex items-center justify-between">
                      <h3 className="font-bold text-sm text-[#f59e0b]">Adicionar Questão Manual (Sem Limite)</h3>
                      <button type="button" onClick={() => setShowCreateQuestionModal(false)} className="text-slate-400 hover:text-white">
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <select
                        value={newQBoard}
                        onChange={e => setNewQBoard(e.target.value)}
                        className="px-3 py-2 rounded-xl border border-blue-900/60 bg-[#020617] text-white text-sm"
                      >
                        {['FCC', 'AOCP', 'IBFC'].map(b => <option key={b} value={b}>Banca {b}</option>)}
                      </select>
                      <input
                        value={newQTopic}
                        onChange={e => setNewQTopic(e.target.value)}
                        placeholder="Assunto da questão"
                        className="sm:col-span-2 px-3 py-2 rounded-xl border border-blue-900/60 bg-[#020617] text-white text-sm"
                      />
                    </div>
                    <textarea
                      rows={3}
                      value={newQStatement}
                      onChange={e => setNewQStatement(e.target.value)}
                      placeholder="Enunciado completo da questão..."
                      className="w-full px-3 py-2 rounded-xl border border-blue-900/60 bg-[#020617] text-white text-sm"
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {newQOptions.map((opt, i) => (
                        <input
                          key={i}
                          value={opt}
                          onChange={e => {
                            const copy = [...newQOptions];
                            copy[i] = e.target.value;
                            setNewQOptions(copy);
                          }}
                          placeholder={`Alternativa ${['A', 'B', 'C', 'D', 'E'][i]}`}
                          className="px-3 py-2 rounded-xl border border-blue-900/60 bg-[#020617] text-white text-sm"
                        />
                      ))}
                      <select
                        value={newQCorrectIndex}
                        onChange={e => setNewQCorrectIndex(Number(e.target.value))}
                        className="px-3 py-2 rounded-xl border border-blue-900/60 bg-[#020617] text-white text-sm"
                      >
                        {['A', 'B', 'C', 'D', 'E'].map((l, idx) => (
                          <option key={l} value={idx}>Gabarito: Letra {l}</option>
                        ))}
                      </select>
                    </div>
                    <textarea
                      rows={2}
                      value={newQExplanation}
                      onChange={e => setNewQExplanation(e.target.value)}
                      placeholder="Explicação / comentário do gabarito..."
                      className="w-full px-3 py-2 rounded-xl border border-blue-900/60 bg-[#020617] text-white text-sm"
                    />
                    <div className="flex justify-end">
                      <button type="submit" className="px-5 py-2.5 rounded-xl bg-[#f59e0b] text-[#0f172a] font-bold text-sm">
                        Salvar no Banco
                      </button>
                    </div>
                  </form>
                )}

                <div className="flex flex-wrap items-center gap-2">
                  {[
                    { id: 'ALL', label: 'Bancas: FCC + AOCP + IBFC' },
                    { id: 'FCC', label: 'Banca: FCC' },
                    { id: 'AOCP', label: 'Banca: AOCP' },
                    { id: 'IBFC', label: 'Banca: IBFC' }
                  ].map(b => (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => { setSelectedBoard(b.id); setCurrentQIndex(0); setIsAnswered(false); setSelectedOption(null); }}
                      className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-all ${
                        selectedBoard === b.id
                          ? 'bg-[#020617] text-[#f59e0b] border-[#f59e0b]'
                          : 'bg-[#0f172a] text-slate-200 border-blue-900/60 hover:bg-slate-800'
                      }`}
                    >
                      {b.label}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => { setSelectedTopic(null); setCurrentQIndex(0); setIsAnswered(false); setSelectedOption(null); }}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all ${
                      !selectedTopic ? 'bg-[#1e3a8a] text-white' : 'bg-[#0f172a] text-slate-200 border border-blue-900/60 hover:bg-slate-800'
                    }`}
                  >
                    Todos os Assuntos
                  </button>
                  {selectedSubject.topics.map(t => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => { setSelectedTopic(t); setCurrentQIndex(0); setIsAnswered(false); setSelectedOption(null); }}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all ${
                        selectedTopic === t ? 'bg-[#1e3a8a] text-white' : 'bg-[#0f172a] text-slate-200 border border-blue-900/60 hover:bg-slate-800'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>

                {currentQuestion ? (
                  <div className="bg-[#0f172a] rounded-2xl p-6 shadow-sm border border-blue-900/50 space-y-5 text-white">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-slate-300 border-b border-blue-900/50 pb-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded-md bg-[#020617] text-[#f59e0b] font-bold">
                          Banca {currentQuestion.board || 'FCC'}
                        </span>
                        <span className="uppercase tracking-wider text-[#f59e0b]">{selectedSubject.name} • {currentQuestion.topic}</span>
                      </div>
                      <span className="text-white">Questão {currentQIndex + 1} de {filteredQuestions.length}</span>
                    </div>

                    <p className="text-base md:text-lg font-medium text-white leading-relaxed">
                      {currentQuestion.statement}
                    </p>

                    <div className="space-y-2.5">
                      {currentQuestion.options.map((opt, idx) => {
                        const letter = ['A', 'B', 'C', 'D', 'E'][idx];
                        let cls = 'border-blue-900/60 hover:border-[#f59e0b] bg-[#020617]/70 text-white';
                        if (isAnswered) {
                          if (idx === currentQuestion.correctIndex) cls = 'border-emerald-500 bg-emerald-950/70 text-white font-semibold';
                          else if (idx === selectedOption) cls = 'border-red-500 bg-red-950/70 text-white';
                        } else if (selectedOption === idx) {
                          cls = 'border-[#f59e0b] bg-[#1e3a8a]/70 text-white font-semibold';
                        }
                        return (
                          <button
                            key={idx}
                            type="button"
                            disabled={isAnswered}
                            onClick={() => setSelectedOption(idx)}
                            className={`w-full text-left p-4 rounded-xl border-2 flex items-start gap-3 transition-all ${cls}`}
                          >
                            <span className="w-7 h-7 rounded-lg bg-[#0f172a] border border-blue-900/60 text-white font-bold text-xs flex items-center justify-center flex-shrink-0">
                              {letter}
                            </span>
                            <span className="text-sm md:text-base text-white">{opt}</span>
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-blue-900/50">
                      <button
                        type="button"
                        onClick={() => setQuestionTab('explanation')}
                        className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                          questionTab === 'explanation' ? 'bg-[#f59e0b] text-[#0f172a]' : 'bg-[#020617] text-white hover:bg-slate-800'
                        }`}
                      >
                        Explicação
                      </button>
                      <button
                        type="button"
                        onClick={() => setQuestionTab('comments')}
                        className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                          questionTab === 'comments' ? 'bg-[#f59e0b] text-[#0f172a]' : 'bg-[#020617] text-white hover:bg-slate-800'
                        }`}
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        Comentários ({currentComments.length})
                      </button>
                      {!isAnswered && (
                        <div className="ml-auto flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              const prevIdx = (currentQIndex - 1 + filteredQuestions.length) % filteredQuestions.length;
                              setCurrentQIndex(prevIdx);
                              setSelectedOption(null);
                              setIsAnswered(false);
                              setLearningNote('');
                              setQuestionTab('explanation');
                            }}
                            className="px-4 py-1.5 rounded-xl text-xs font-bold bg-[#020617] hover:bg-slate-800 text-white border border-blue-900/60 flex items-center gap-1.5"
                          >
                            <ChevronLeft className="w-3.5 h-3.5" /> Voltar
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setQuestionTab('explanation');
                              if (selectedOption !== null) handleAnswerQuestion();
                              else showToast('Selecione uma alternativa (A a E) para resolver.', 'error');
                            }}
                            className="px-4 py-1.5 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white flex items-center gap-1.5"
                          >
                            <Check className="w-3.5 h-3.5" /> Resolver
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const nextIdx = (currentQIndex + 1) % filteredQuestions.length;
                              setCurrentQIndex(nextIdx);
                              setSelectedOption(null);
                              setIsAnswered(false);
                              setLearningNote('');
                              setQuestionTab('explanation');
                            }}
                            className="px-4 py-1.5 rounded-xl text-xs font-bold bg-[#1e3a8a] hover:bg-blue-800 text-white flex items-center gap-1.5"
                          >
                            Próxima <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>

                    {questionTab === 'comments' ? (
                      <div className="bg-[#020617]/80 p-4 rounded-xl border border-blue-900/50 space-y-4">
                        <form onSubmit={handleAddComment} className="flex flex-col sm:flex-row gap-2">
                          <input
                            value={commentText}
                            onChange={e => setCommentText(e.target.value)}
                            placeholder="Escreva um comentário ou macete..."
                            className="flex-1 px-3 py-2 text-sm rounded-lg border border-blue-900/60 bg-[#0f172a] text-white placeholder-slate-400"
                          />
                          <button type="submit" className="px-4 py-2 bg-[#f59e0b] text-[#0f172a] font-bold text-sm rounded-lg">
                            Comentar
                          </button>
                        </form>
                        {currentComments.length === 0 ? (
                          <p className="text-xs text-slate-300 text-center py-3">Nenhum comentário nesta questão ainda.</p>
                        ) : (
                          <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
                            {currentComments.map(c => (
                              <div key={c.id} className="bg-[#0f172a] p-3 rounded-xl border border-blue-900/50 space-y-1">
                                <div className="flex items-center justify-between text-[11px] text-slate-300">
                                  <span className="font-bold text-[#f59e0b]">{c.author}</span>
                                  <span>{new Date(c.date).toLocaleDateString('pt-BR')}</span>
                                </div>
                                <p className="text-sm text-white whitespace-pre-wrap">{c.text}</p>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ) : !isAnswered ? (
                      <button
                        type="button"
                        onClick={handleAnswerQuestion}
                        disabled={selectedOption === null}
                        className="w-full py-3.5 bg-[#1e3a8a] hover:bg-blue-800 text-white font-bold rounded-xl disabled:opacity-40"
                      >
                        Responder e Conferir Gabarito
                      </button>
                    ) : (
                      <div className="space-y-4">
                        <div className={`p-4 rounded-xl border ${
                          selectedOption === currentQuestion.correctIndex
                            ? 'bg-emerald-950/70 border-emerald-500/60 text-white'
                            : 'bg-red-950/70 border-red-500/60 text-white'
                        }`}>
                          <div className="font-bold flex items-center gap-2 mb-1">
                            {selectedOption === currentQuestion.correctIndex
                              ? <><CheckCircle2 className="w-5 h-5 text-emerald-400" /> Excelente! Você acertou.</>
                              : <><XCircle className="w-5 h-5 text-red-400" /> Gabarito oficial: Letra {['A', 'B', 'C', 'D', 'E'][currentQuestion.correctIndex]}.</>}
                          </div>
                          <p className="text-sm text-slate-100 leading-relaxed mt-2">{currentQuestion.explanation}</p>
                        </div>

                        <div className="bg-[#020617]/80 p-4 rounded-xl border border-blue-900/50 space-y-2">
                          <label className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                            <BookMarked className="w-4 h-4 text-[#f59e0b]" /> Registre o que você aprendeu
                          </label>
                          <div className="flex gap-2">
                            <input
                              value={learningNote}
                              onChange={e => setLearningNote(e.target.value)}
                              placeholder="Ex: Atenção à exceção do artigo..."
                              className="flex-1 px-3 py-2 text-sm rounded-lg border border-blue-900/60 bg-[#0f172a] text-white placeholder-slate-400"
                            />
                            <button type="button" onClick={handleSaveLearningNote} className="px-4 py-2 bg-[#f59e0b] text-[#0f172a] font-bold text-sm rounded-lg flex items-center gap-1.5">
                              <Save className="w-4 h-4" /> Salvar
                            </button>
                          </div>
                        </div>

                        <div className="flex justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              const prevIdx = (currentQIndex - 1 + filteredQuestions.length) % filteredQuestions.length;
                              setCurrentQIndex(prevIdx);
                              setSelectedOption(null);
                              setIsAnswered(false);
                              setLearningNote('');
                              setQuestionTab('explanation');
                            }}
                            className="px-6 py-3 bg-[#020617] hover:bg-slate-800 text-white border border-blue-900/60 font-bold rounded-xl flex items-center gap-2"
                          >
                            <ChevronLeft className="w-4 h-4" /> Voltar
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const nextIdx = (currentQIndex + 1) % filteredQuestions.length;
                              setCurrentQIndex(nextIdx);
                              setSelectedOption(null);
                              setIsAnswered(false);
                              setLearningNote('');
                              setQuestionTab('explanation');
                            }}
                            className="px-6 py-3 bg-[#1e3a8a] hover:bg-blue-800 text-white font-bold rounded-xl flex items-center gap-2"
                          >
                            Próxima Questão <ArrowRight className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="bg-[#0f172a] rounded-2xl p-10 text-center border border-blue-900/50 text-white">
                    <p className="text-slate-300 mb-4">Ainda não há questões cadastradas para este filtro.</p>
                    <button
                      type="button"
                      onClick={() => handleGenerateQuestionAI(1)}
                      className="px-5 py-2.5 bg-[#f59e0b] text-[#0f172a] font-bold rounded-xl inline-flex items-center gap-2"
                    >
                      <Sparkles className="w-4 h-4" /> Gerar Questão com IA agora
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* 3. FLASHCARDS */}
        {activeTab === 'flashcards' && (
          <div className="space-y-6 text-white">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-2xl font-bold text-white">Flashcards PMBA</h2>
                <p className="text-slate-300 text-sm">Toque no cartão para virar e avalie seu domínio.</p>
              </div>
              <button
                type="button"
                onClick={() => setFcShowForm(prev => !prev)}
                className="px-4 py-2.5 rounded-xl bg-[#f59e0b] hover:bg-[#d97706] text-[#0f172a] font-bold text-sm flex items-center gap-2 self-start sm:self-auto"
              >
                <Plus className="w-4 h-4" /> {fcShowForm ? 'Fechar Formulário' : 'Novo Flashcard'}
              </button>
            </div>

            {fcShowForm && (
              <form onSubmit={handleCreateFlashcard} className="bg-[#0f172a] rounded-2xl p-5 border border-blue-900/50 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <select value={fcSubjectId} onChange={e => setFcSubjectId(e.target.value)} className="px-3 py-2 rounded-xl border border-blue-900/60 bg-[#020617] text-white text-sm">
                    {SUBJECTS.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                  <select value={fcBoard} onChange={e => setFcBoard(e.target.value)} className="px-3 py-2 rounded-xl border border-blue-900/60 bg-[#020617] text-white text-sm">
                    {['FCC', 'AOCP', 'IBFC'].map(b => <option key={b} value={b}>Banca {b}</option>)}
                  </select>
                </div>
                <textarea rows={2} value={fcFront} onChange={e => setFcFront(e.target.value)} placeholder="Frente do cartão..." className="w-full px-3 py-2 rounded-xl border border-blue-900/60 bg-[#020617] text-white text-sm" />
                <textarea rows={3} value={fcBack} onChange={e => setFcBack(e.target.value)} placeholder="Verso do cartão..." className="w-full px-3 py-2 rounded-xl border border-blue-900/60 bg-[#020617] text-white text-sm" />
                <div className="flex justify-end">
                  <button type="submit" className="px-5 py-2.5 rounded-xl bg-[#1e3a8a] hover:bg-blue-800 text-white font-bold text-sm flex items-center gap-2">
                    <Save className="w-4 h-4" /> Salvar Flashcard
                  </button>
                </div>
              </form>
            )}

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => { setFcSubjectFilter('ALL'); setFcIndex(0); setFcFlipped(false); }}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold border ${
                  fcSubjectFilter === 'ALL' ? 'bg-[#1e3a8a] text-[#f59e0b] border-[#f59e0b]' : 'bg-[#0f172a] text-slate-200 border-blue-900/50'
                }`}
              >
                Todas ({allFlashcards.length})
              </button>
              {SUBJECTS.map(sub => {
                const cnt = allFlashcards.filter(c => c.subjectId === sub.id).length;
                if (cnt === 0) return null;
                return (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => { setFcSubjectFilter(sub.id); setFcIndex(0); setFcFlipped(false); }}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border ${
                      fcSubjectFilter === sub.id ? 'bg-[#1e3a8a] text-[#f59e0b] border-[#f59e0b]' : 'bg-[#0f172a] text-slate-200 border-blue-900/50'
                    }`}
                  >
                    {sub.name} ({cnt})
                  </button>
                );
              })}
            </div>

            {currentFlashcard ? (
              <div className="bg-[#0f172a] rounded-2xl p-6 border border-blue-900/50 shadow-sm space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-md bg-[#020617] text-[#f59e0b] font-bold">Banca {currentFlashcard.board || 'FCC'}</span>
                    <span className="font-bold text-slate-300 uppercase">{getSubjectById(currentFlashcard.subjectId).name}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-slate-400">Card {fcIndex + 1} de {filteredFlashcards.length}</span>
                    <button
                      type="button"
                      onClick={() => handleDeleteCustomFlashcard(currentFlashcard.id)}
                      className="p-1.5 text-slate-400 hover:text-red-400 rounded-lg"
                      title="Excluir flashcard"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setFcFlipped(prev => !prev)}
                  className={`w-full min-h-[220px] rounded-2xl p-6 md:p-8 border-2 text-left flex flex-col justify-between transition-all ${
                    fcFlipped
                      ? 'bg-gradient-to-br from-[#020617] to-[#172554] border-[#f59e0b]/70'
                      : 'bg-[#020617]/80 border-blue-900/60 hover:border-[#f59e0b]/60'
                  }`}
                >
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#f59e0b]">
                    {fcFlipped ? 'Verso • Resposta / Macete' : 'Frente • Toque para virar'}
                  </div>
                  <p className="text-lg md:text-xl font-medium text-white leading-relaxed my-4 whitespace-pre-wrap">
                    {fcFlipped ? currentFlashcard.back : currentFlashcard.front}
                  </p>
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>
                      Status: {currentFlashcard.rating === 'easy' ? 'Fácil' : currentFlashcard.rating === 'hard' ? 'Difícil' : 'Médio'}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[#f59e0b] font-semibold">
                      <RefreshCw className="w-3.5 h-3.5" /> Virar cartão
                    </span>
                  </div>
                </button>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-blue-900/50">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setFcFlipped(false);
                        setFcIndex(prev => (prev - 1 + filteredFlashcards.length) % filteredFlashcards.length);
                      }}
                      className="px-4 py-2 rounded-xl bg-[#020617] border border-blue-900/60 text-white text-xs font-bold hover:bg-slate-800 flex items-center gap-1.5"
                    >
                      <ChevronLeft className="w-4 h-4" /> Anterior
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setFcFlipped(false);
                        setFcIndex(prev => (prev + 1) % filteredFlashcards.length);
                      }}
                      className="px-4 py-2 rounded-xl bg-[#020617] border border-blue-900/60 text-white text-xs font-bold hover:bg-slate-800 flex items-center gap-1.5"
                    >
                      Próximo <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button type="button" onClick={() => handleRateFlashcard('hard')} className="px-3.5 py-2 rounded-xl bg-red-950/80 border border-red-500/60 text-red-200 text-xs font-bold">Difícil</button>
                    <button type="button" onClick={() => handleRateFlashcard('medium')} className="px-3.5 py-2 rounded-xl bg-amber-950/80 border border-[#f59e0b]/60 text-[#f59e0b] text-xs font-bold">Médio</button>
                    <button type="button" onClick={() => handleRateFlashcard('easy')} className="px-3.5 py-2 rounded-xl bg-emerald-950/80 border border-emerald-500/60 text-emerald-200 text-xs font-bold">Fácil</button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-[#0f172a] rounded-2xl p-10 text-center border border-blue-900/50 text-slate-300 text-sm">
                Nenhum flashcard encontrado para esse filtro.
              </div>
            )}
          </div>
        )}

        {/* 4. MAPAS MENTAIS */}
        {activeTab === 'mindmaps' && (
          <div className="space-y-6 text-white">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-2xl font-bold text-white flex items-center gap-2">
                  <Network className="w-6 h-6 text-[#f59e0b]" /> Mapas Mentais PMBA
                </h2>
                <p className="text-slate-300 text-sm">Visualize conexões, conceitos-chave e pegadinhas de banca.</p>
              </div>
              <button
                type="button"
                onClick={() => setMmShowForm(prev => !prev)}
                className="px-4 py-2.5 rounded-xl bg-[#f59e0b] hover:bg-[#d97706] text-[#0f172a] font-bold text-sm flex items-center gap-2 self-start sm:self-auto"
              >
                <Plus className="w-4 h-4" /> {mmShowForm ? 'Fechar Formulário' : 'Novo Mapa Mental'}
              </button>
            </div>

            {mmShowForm && (
              <form onSubmit={handleCreateMindMap} className="bg-[#0f172a] rounded-2xl p-5 border border-blue-900/50 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input value={mmTitle} onChange={e => setMmTitle(e.target.value)} placeholder="Título do mapa..." className="sm:col-span-2 px-3 py-2 rounded-xl border border-blue-900/60 bg-[#020617] text-white text-sm" />
                  <select value={mmBoard} onChange={e => setMmBoard(e.target.value)} className="px-3 py-2 rounded-xl border border-blue-900/60 bg-[#020617] text-white text-sm">
                    {['FCC', 'AOCP', 'IBFC'].map(b => <option key={b} value={b}>Banca {b}</option>)}
                  </select>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input value={mmCenter} onChange={e => setMmCenter(e.target.value)} placeholder="Nó central..." className="sm:col-span-2 px-3 py-2 rounded-xl border border-blue-900/60 bg-[#020617] text-white text-sm" />
                  <select value={mmSubjectId} onChange={e => setMmSubjectId(e.target.value)} className="px-3 py-2 rounded-xl border border-blue-900/60 bg-[#020617] text-white text-sm">
                    {SUBJECTS.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                </div>
                <textarea rows={3} value={mmBranchesText} onChange={e => setMmBranchesText(e.target.value)} placeholder="Ramo: item 1, item 2" className="w-full px-3 py-2 rounded-xl border border-blue-900/60 bg-[#020617] text-white text-sm" />
                <div className="flex justify-end">
                  <button type="submit" className="px-5 py-2.5 rounded-xl bg-[#1e3a8a] hover:bg-blue-800 text-white font-bold text-sm flex items-center gap-2">
                    <Save className="w-4 h-4" /> Salvar Mapa Mental
                  </button>
                </div>
              </form>
            )}

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setMmSubjectFilter('ALL')}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold border ${
                  mmSubjectFilter === 'ALL' ? 'bg-[#1e3a8a] text-[#f59e0b] border-[#f59e0b]' : 'bg-[#0f172a] text-slate-200 border-blue-900/50'
                }`}
              >
                Todos ({allMindMaps.length})
              </button>
              {SUBJECTS.map(sub => {
                const cnt = allMindMaps.filter(m => m.subjectId === sub.id).length;
                if (cnt === 0) return null;
                return (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => setMmSubjectFilter(sub.id)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border ${
                      mmSubjectFilter === sub.id ? 'bg-[#1e3a8a] text-[#f59e0b] border-[#f59e0b]' : 'bg-[#0f172a] text-slate-200 border-blue-900/50'
                    }`}
                  >
                    {sub.name} ({cnt})
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              <div className="space-y-2.5">
                {filteredMindMaps.map(map => {
                  const isSelected = activeMindMap?.id === map.id;
                  return (
                    <div
                      key={map.id}
                      className={`p-4 rounded-2xl border transition-all flex items-start justify-between gap-2 ${
                        isSelected ? 'bg-[#1e3a8a]/70 border-[#f59e0b] shadow-md' : 'bg-[#0f172a] border-blue-900/50 hover:border-[#f59e0b]/60'
                      }`}
                    >
                      <button type="button" onClick={() => setMmSelectedId(map.id)} className="text-left flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2 text-[11px] font-bold uppercase mb-1">
                          <span className="text-[#f59e0b]">{getSubjectById(map.subjectId).name}</span>
                          <span className="px-2 py-0.5 rounded bg-[#020617] text-slate-200">{map.board || 'FCC'}</span>
                        </div>
                        <div className="font-bold text-sm text-white truncate">{map.title}</div>
                        <div className="text-xs text-slate-400 mt-0.5">{map.branches?.length || 0} ramificações</div>
                      </button>
                      <button type="button" onClick={() => handleDeleteMindMap(map.id)} className="p-1.5 text-slate-400 hover:text-red-400 rounded-lg" title="Excluir mapa mental">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  );
                })}
              </div>

              <div className="lg:col-span-2">
                {activeMindMap ? (
                  <div className="bg-[#0f172a] rounded-2xl p-6 border border-blue-900/50 space-y-6">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-blue-900/50 pb-4">
                      <div>
                        <span className="text-xs font-bold uppercase text-[#f59e0b]">
                          {getSubjectById(activeMindMap.subjectId).name} • Banca {activeMindMap.board || 'FCC'}
                        </span>
                        <h3 className="text-xl font-bold text-white">{activeMindMap.title}</h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteMindMap(activeMindMap.id)}
                        className="px-3 py-1.5 rounded-xl bg-red-950/70 border border-red-500/50 text-red-200 text-xs font-bold flex items-center gap-1.5 hover:bg-red-900/70"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Excluir
                      </button>
                    </div>

                    <div className="flex justify-center">
                      <div className="px-6 py-4 rounded-2xl bg-gradient-to-r from-[#020617] to-[#1e3a8a] border-2 border-[#f59e0b] text-center shadow-lg max-w-md">
                        <div className="text-[10px] font-bold uppercase tracking-widest text-[#f59e0b] mb-1">Nó Central</div>
                        <div className="text-lg font-bold text-white">{activeMindMap.center}</div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {(activeMindMap.branches || []).map((branch, idx) => (
                        <div key={idx} className="bg-[#020617]/80 rounded-2xl p-4 border-l-4 border-[#f59e0b] border border-blue-900/50 space-y-2.5">
                          <div className="flex items-center gap-2 font-bold text-sm text-[#f59e0b]">
                            <GitBranch className="w-4 h-4 flex-shrink-0" />
                            <span>{branch.title}</span>
                          </div>
                          <ul className="space-y-1.5 pl-1">
                            {(branch.items || []).map((item, i) => (
                              <li key={i} className="text-sm text-slate-100 flex items-start gap-2">
                                <span className="w-1.5 h-1.5 rounded-full bg-blue-400 mt-2 flex-shrink-0" />
                                <span>{item}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="bg-[#0f172a] rounded-2xl p-10 text-center border border-blue-900/50 text-slate-300 text-sm">
                    Nenhum mapa mental disponível. Crie um novo acima.
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* 5. PROFESSOR DE IA */}
        {activeTab === 'ai' && (
          <div className="bg-[#0f172a] rounded-2xl shadow-sm border border-blue-900/50 flex flex-col h-[calc(100vh-8rem)] text-white">
            <div className="p-4 border-b border-blue-900/50 flex items-center gap-3 bg-[#020617] text-white rounded-t-2xl">
              <div className="p-2 bg-[#f59e0b] rounded-xl text-[#0f172a]">
                <GraduationCap className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-bold text-base text-white">Professor Mentor PMBA (IA)</h2>
                <p className="text-xs text-slate-300">Tire dúvidas, peça resumos ou macetes de prova</p>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-[#0b1120]/70">
              {(activeStudent.chatHistory || []).map((msg, idx) => (
                <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[85%] md:max-w-[75%] rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-sm whitespace-pre-wrap ${
                    msg.role === 'user'
                      ? 'bg-[#1e3a8a] text-white rounded-br-none border border-blue-700/60'
                      : 'bg-[#0f172a] border border-blue-900/60 text-white rounded-bl-none'
                  }`}>
                    {msg.text}
                  </div>
                </div>
              ))}
              {chatLoading && (
                <div className="flex justify-start">
                  <div className="bg-[#0f172a] border border-blue-900/60 rounded-2xl px-4 py-3 text-sm text-slate-200 flex items-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin text-[#f59e0b]" /> Professor digitando...
                  </div>
                </div>
              )}
              <div ref={chatEndRef} />
            </div>

            <form onSubmit={handleSendChat} className="p-4 border-t border-blue-900/50 bg-[#020617] rounded-b-2xl flex gap-2">
              <input
                value={chatInput}
                onChange={e => setChatInput(e.target.value)}
                placeholder="Pergunte sobre crase, Art. 144, História da Bahia..."
                className="flex-1 px-4 py-2.5 rounded-xl border border-blue-900/60 bg-[#0f172a] text-white placeholder-slate-400 text-sm focus:outline-none focus:border-[#f59e0b]"
              />
              <button type="submit" disabled={chatLoading || !chatInput.trim()} className="px-5 py-2.5 bg-[#f59e0b] hover:bg-[#d97706] text-[#0f172a] font-bold rounded-xl disabled:opacity-40 flex items-center gap-2">
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        )}

        {/* 6. ÁREA DE REVISÃO */}
        {activeTab === 'review' && (
          <div className="space-y-6 text-white">
            <div>
              <h2 className="text-2xl font-bold text-white">Área de Revisão</h2>
              <p className="text-slate-300 text-sm">Refaça seus erros, gerencie assuntos pendentes e consulte suas anotações.</p>
            </div>

            <div className="flex flex-wrap gap-2 border-b border-blue-900/50 pb-2">
              {[
                { id: 'wrong', label: `Questões Erradas (${activeStudent.wrongQuestionIds?.length || 0})` },
                { id: 'topics', label: 'Assuntos para Revisar' },
                { id: 'notes', label: 'Anotações Pessoais' }
              ].map(t => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setReviewSubTab(t.id)}
                  className={`px-4 py-2 rounded-xl text-sm font-semibold ${
                    reviewSubTab === t.id ? 'bg-[#1e3a8a] text-[#f59e0b] border border-[#f59e0b]' : 'bg-[#0f172a] text-slate-200 border border-blue-900/50'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {reviewSubTab === 'wrong' && (
              <div className="space-y-4">
                {(activeStudent.wrongQuestionIds || []).length === 0 ? (
                  <div className="bg-[#0f172a] rounded-2xl p-10 text-center border border-blue-900/50 text-slate-300">
                    <CheckCircle2 className="w-10 h-10 mx-auto mb-2 text-emerald-400 opacity-80" />
                    Nenhuma questão errada pendente!
                  </div>
                ) : (
                  activeStudent.wrongQuestionIds.map(qId => {
                    const q = allQuestions.find(item => item.id === qId);
                    if (!q) return null;
                    const sub = getSubjectById(q.subjectId);
                    return (
                      <div key={qId} className="bg-[#0f172a] rounded-2xl p-5 border border-blue-900/50 flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div>
                          <span className="text-xs font-bold text-red-400 uppercase">Banca {q.board || 'FCC'} • {sub.name} • {q.topic}</span>
                          <p className="text-sm font-medium text-white mt-1 line-clamp-2">{q.statement}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedSubject(sub);
                            setSelectedTopic(null);
                            const idx = allQuestions.filter(x => normalizeSubjectId(x.subjectId) === sub.id).findIndex(x => x.id === q.id);
                            setCurrentQIndex(idx >= 0 ? idx : 0);
                            setIsAnswered(false);
                            setSelectedOption(null);
                            setActiveTab('subjects');
                          }}
                          className="px-4 py-2 bg-[#1e3a8a] text-white text-xs font-bold rounded-xl hover:bg-blue-800 flex items-center gap-1.5 self-start md:self-auto"
                        >
                          <RefreshCw className="w-3.5 h-3.5" /> Refazer Questão
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            )}

            {reviewSubTab === 'topics' && (
              <div className="space-y-4">
                <div className="bg-[#0f172a] p-4 rounded-2xl border border-blue-900/50 flex flex-col sm:flex-row gap-2">
                  <select value={newTopicSubject} onChange={e => setNewTopicSubject(e.target.value)} className="px-3 py-2 rounded-xl border border-blue-900/60 bg-[#020617] text-white text-sm">
                    {SUBJECTS.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                  <input value={newTopicName} onChange={e => setNewTopicName(e.target.value)} placeholder="Nome do assunto para revisar..." className="flex-1 px-3 py-2 rounded-xl border border-blue-900/60 bg-[#020617] text-white text-sm" />
                  <button
                    type="button"
                    onClick={() => {
                      if (!newTopicName.trim()) return;
                      updateActiveStudent(s => ({
                        ...s,
                        reviewTopics: [{ id: 't_' + Date.now(), subjectId: normalizeSubjectId(newTopicSubject), topic: newTopicName.trim(), note: 'Adicionado manualmente', reviewed: false, createdAt: new Date().toISOString() }, ...(s.reviewTopics || [])]
                      }));
                      setNewTopicName('');
                      showToast('Assunto adicionado para revisão!');
                    }}
                    className="px-5 py-2 bg-[#f59e0b] text-[#0f172a] font-bold text-sm rounded-xl"
                  >
                    Adicionar
                  </button>
                </div>

                {(activeStudent.reviewTopics || []).map(item => (
                  <div key={item.id} className="bg-[#0f172a] p-4 rounded-2xl border border-blue-900/50 flex items-center justify-between gap-3">
                    <div>
                      <div className={`font-semibold text-sm ${item.reviewed ? 'line-through text-slate-400' : 'text-white'}`}>{item.topic}</div>
                      <div className="text-xs text-slate-300">{getSubjectById(item.subjectId).name} • {item.note}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => updateActiveStudent(s => ({
                          ...s,
                          reviewTopics: s.reviewTopics.map(t => t.id === item.id ? { ...t, reviewed: !t.reviewed } : t)
                        }))}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold ${item.reviewed ? 'bg-[#020617] text-slate-300 border border-blue-900/60' : 'bg-emerald-950 text-emerald-300 border border-emerald-500/50'}`}
                      >
                        {item.reviewed ? 'Reabrir' : 'Marcar Revisado'}
                      </button>
                      <button type="button" onClick={() => updateActiveStudent(s => ({ ...s, reviewTopics: s.reviewTopics.filter(t => t.id !== item.id) }))} className="p-1.5 text-slate-400 hover:text-red-400">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {reviewSubTab === 'notes' && (
              <div className="space-y-4">
                <div className="bg-[#0f172a] p-5 rounded-2xl border border-blue-900/50 space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <input value={newNoteTitle} onChange={e => setNewNoteTitle(e.target.value)} placeholder="Título da anotação" className="sm:col-span-2 px-3 py-2 rounded-xl border border-blue-900/60 bg-[#020617] text-white text-sm" />
                    <select value={newNoteSubject} onChange={e => setNewNoteSubject(e.target.value)} className="px-3 py-2 rounded-xl border border-blue-900/60 bg-[#020617] text-white text-sm">
                      {SUBJECTS.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                    </select>
                  </div>
                  <textarea rows={3} value={newNoteContent} onChange={e => setNewNoteContent(e.target.value)} placeholder="Escreva seu resumo ou macete..." className="w-full px-3 py-2 rounded-xl border border-blue-900/60 bg-[#020617] text-white text-sm" />
                  <div className="flex justify-end gap-2">
                    {editingNoteId && (
                      <button type="button" onClick={() => { setEditingNoteId(null); setNewNoteTitle(''); setNewNoteContent(''); }} className="px-4 py-2 text-xs font-bold text-white bg-[#020617] border border-blue-900/60 rounded-xl">
                        Cancelar
                      </button>
                    )}
                    <button type="button" onClick={handleSaveNote} className="px-5 py-2 bg-[#f59e0b] text-[#0f172a] font-bold text-sm rounded-xl flex items-center gap-1.5">
                      <Save className="w-4 h-4" /> {editingNoteId ? 'Atualizar' : 'Salvar Anotação'}
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {(activeStudent.notes || []).map(note => (
                    <div key={note.id} className="bg-[#0f172a] p-5 rounded-2xl border border-blue-900/50 space-y-2">
                      <div className="flex items-start justify-between">
                        <div>
                          <span className="text-[11px] font-bold uppercase text-[#f59e0b]">{getSubjectById(note.subjectId).name}</span>
                          <h4 className="font-bold text-white">{note.title}</h4>
                        </div>
                        <div className="flex gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingNoteId(note.id);
                              setNewNoteTitle(note.title);
                              setNewNoteContent(note.content);
                              setNewNoteSubject(normalizeSubjectId(note.subjectId));
                            }}
                            className="p-1.5 text-slate-400 hover:text-[#f59e0b]"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button type="button" onClick={() => updateActiveStudent(s => ({ ...s, notes: s.notes.filter(n => n.id !== note.id) }))} className="p-1.5 text-slate-400 hover:text-red-400">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                      <p className="text-sm text-slate-200 whitespace-pre-wrap">{note.content}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* 7. CRONOGRAMA DE ESTUDOS */}
        {activeTab === 'schedule' && (() => {
          const scheduleData = activeStudent.schedule || DEFAULT_SCHEDULE;
          const dayTasks = scheduleData[selectedDay] || [];

          const toggleTask = (taskId) => {
            updateActiveStudent(s => {
              const current = s.schedule || DEFAULT_SCHEDULE;
              const updatedDay = (current[selectedDay] || []).map(t => t.id === taskId ? { ...t, done: !t.done } : t);
              return { ...s, schedule: { ...current, [selectedDay]: updatedDay } };
            });
          };

          const addTask = () => {
            if (!newTaskText.trim()) return;
            updateActiveStudent(s => {
              const current = s.schedule || DEFAULT_SCHEDULE;
              const updatedDay = [...(current[selectedDay] || []), { id: 't_' + Date.now(), subject: newTaskSubject, task: newTaskText.trim(), done: false }];
              return { ...s, schedule: { ...current, [selectedDay]: updatedDay } };
            });
            setNewTaskText('');
            showToast('Meta adicionada ao cronograma!');
          };

          const removeTask = (taskId) => {
            updateActiveStudent(s => {
              const current = s.schedule || DEFAULT_SCHEDULE;
              const updatedDay = (current[selectedDay] || []).filter(t => t.id !== taskId);
              return { ...s, schedule: { ...current, [selectedDay]: updatedDay } };
            });
          };

          return (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-bold text-white">Cronograma Semanal</h2>
                <p className="text-slate-300 text-sm">Organize suas metas diárias, cronômetro de sessão e Pomodoro.</p>
              </div>

              <div className="bg-gradient-to-r from-[#020617] to-[#1e3a8a] border border-blue-900/50 rounded-2xl p-5 text-white space-y-4">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="p-3 rounded-xl bg-[#f59e0b] text-[#0f172a]">
                      <Bike className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-xs font-bold uppercase tracking-wider text-[#f59e0b]">Cronômetro de Sessão</div>
                      <div className="text-2xl font-bold font-mono text-white">
                        {formatTime((activeStudent.motodonSeconds || 0) + motodonSessionElapsed)}
                      </div>
                      <div className="text-xs text-slate-200">
                        Acumulado: {formatHoursMinutes(activeStudent.motodonSeconds || 0)} • Sessão atual: {formatTime(motodonSessionElapsed)}
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button type="button" onClick={() => setMotodonRunning(prev => !prev)} className="px-4 py-2.5 rounded-xl bg-[#f59e0b] text-[#0f172a] font-bold text-sm flex items-center gap-2">
                      {motodonRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                      {motodonRunning ? 'Pausar' : 'Iniciar'}
                    </button>
                    <button type="button" disabled={motodonSessionElapsed === 0} onClick={() => handleSaveMotodonSession(motodonSessionElapsed, 'Cronômetro')} className="px-4 py-2.5 rounded-xl bg-white/15 text-white font-bold text-sm disabled:opacity-40">
                      Salvar Sessão
                    </button>
                    <button
                      type="button"
                      disabled={!motodonRunning && motodonSessionElapsed === 0}
                      onClick={() => { setMotodonRunning(false); setMotodonSessionElapsed(0); showToast('Sessão atual resetada!'); }}
                      className="px-4 py-2.5 rounded-xl bg-[#020617]/70 text-white border border-blue-900/60 font-bold text-sm flex items-center gap-1.5 disabled:opacity-40"
                    >
                      <RefreshCw className="w-4 h-4" /> Resetar
                    </button>
                  </div>
                </div>

                <form onSubmit={handleAddManualMotodon} className="flex flex-col sm:flex-row gap-2 pt-3 border-t border-white/10">
                  <input type="number" min="1" value={motodonManualMinutes} onChange={e => setMotodonManualMinutes(e.target.value)} placeholder="Adicionar minutos manualmente (ex: 30)" className="flex-1 px-3 py-2 rounded-xl bg-[#0f172a] text-white placeholder-slate-400 border border-blue-900/60 text-sm" />
                  <button type="submit" className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-sm">+ Registrar Minutos</button>
                </form>
              </div>

              <div className="bg-[#0f172a] rounded-2xl p-5 border border-blue-900/50 space-y-4 text-white">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="p-3 rounded-xl bg-[#1e3a8a] text-[#f59e0b]">
                      <Timer className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-xs font-bold uppercase tracking-wider text-[#f59e0b]">Método Pomodoro</div>
                      <div className="text-2xl font-bold font-mono text-white">{formatTime(pomodoroSecondsLeft)}</div>
                      <div className="text-xs text-slate-300">Modo: {POMODORO_MODES[pomodoroMode].label} • Ciclos: {pomodoroCycles}</div>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {Object.entries(POMODORO_MODES).map(([modeKey, cfg]) => (
                      <button
                        key={modeKey}
                        type="button"
                        onClick={() => handleSelectPomodoroMode(modeKey)}
                        className={`px-3 py-2 rounded-xl text-xs font-bold border ${
                          pomodoroMode === modeKey ? 'bg-[#020617] text-[#f59e0b] border-[#f59e0b]' : 'bg-[#020617]/60 text-white border-blue-900/60'
                        }`}
                      >
                        {cfg.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-blue-900/50">
                  <button type="button" onClick={() => setPomodoroRunning(prev => !prev)} className="px-4 py-2 rounded-xl bg-[#1e3a8a] text-white font-bold text-sm flex items-center gap-2">
                    {pomodoroRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                    {pomodoroRunning ? 'Pausar' : 'Iniciar'}
                  </button>
                  <button type="button" onClick={handleResetPomodoro} className="px-4 py-2 rounded-xl bg-[#020617] text-white border border-blue-900/60 font-bold text-sm flex items-center gap-2">
                    <RefreshCw className="w-4 h-4" /> Resetar
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {WEEK_DAYS.map(day => {
                  const isActive = selectedDay === day.id;
                  const tasks = scheduleData[day.id] || [];
                  const doneCount = tasks.filter(t => t.done).length;
                  return (
                    <button
                      key={day.id}
                      type="button"
                      onClick={() => setSelectedDay(day.id)}
                      className={`px-4 py-2.5 rounded-xl text-sm font-semibold flex items-center gap-2 ${
                        isActive ? 'bg-[#1e3a8a] text-[#f59e0b] border border-[#f59e0b]' : 'bg-[#0f172a] text-white border border-blue-900/50'
                      }`}
                    >
                      <span>{day.label}</span>
                      <span className={`text-[11px] px-1.5 py-0.5 rounded-full ${isActive ? 'bg-[#f59e0b] text-[#0f172a]' : 'bg-[#020617] text-slate-200'}`}>
                        {doneCount}/{tasks.length}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="bg-[#0f172a] p-4 rounded-2xl border border-blue-900/50 flex flex-col sm:flex-row gap-2">
                <select value={newTaskSubject} onChange={e => setNewTaskSubject(e.target.value)} className="px-3 py-2 rounded-xl border border-blue-900/60 bg-[#020617] text-white text-sm">
                  {SUBJECTS.map(s => <option key={s.id} value={s.name}>{s.name}</option>)}
                  <option value="Revisão Geral">Revisão Geral</option>
                </select>
                <input value={newTaskText} onChange={e => setNewTaskText(e.target.value)} placeholder="Ex: 15 questões + Estudo Reverso..." className="flex-1 px-3 py-2 rounded-xl border border-blue-900/60 bg-[#020617] text-white text-sm" />
                <button type="button" onClick={addTask} className="px-5 py-2 bg-[#f59e0b] text-[#0f172a] font-bold text-sm rounded-xl flex items-center justify-center gap-1.5">
                  <Plus className="w-4 h-4" /> Adicionar
                </button>
              </div>

              <div className="space-y-3">
                {dayTasks.length === 0 ? (
                  <div className="bg-[#0f172a] rounded-2xl p-10 text-center border border-blue-900/50 text-slate-300 text-sm">
                    <Calendar className="w-8 h-8 mx-auto mb-2 opacity-50" />
                    Nenhuma meta cadastrada para este dia.
                  </div>
                ) : (
                  dayTasks.map(item => (
                    <div key={item.id} className={`bg-[#0f172a] p-4 rounded-2xl border flex items-center justify-between gap-3 ${item.done ? 'border-emerald-500/50 bg-emerald-950/30' : 'border-blue-900/50'}`}>
                      <button type="button" onClick={() => toggleTask(item.id)} className="flex items-center gap-3 text-left flex-1">
                        <div className={`w-6 h-6 rounded-lg border-2 flex items-center justify-center flex-shrink-0 ${item.done ? 'bg-emerald-500 border-emerald-500 text-white' : 'border-slate-500'}`}>
                          {item.done && <Check className="w-4 h-4" />}
                        </div>
                        <div>
                          <div className={`text-xs font-bold uppercase ${item.done ? 'text-emerald-400' : 'text-[#f59e0b]'}`}>{item.subject}</div>
                          <div className={`text-sm font-medium ${item.done ? 'line-through text-slate-400' : 'text-white'}`}>{item.task}</div>
                        </div>
                      </button>
                      <button type="button" onClick={() => removeTask(item.id)} className="p-2 text-slate-400 hover:text-red-400 rounded-lg">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          );
        })()}
      </main>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MentoriaApp />
    </ErrorBoundary>
  );
}
```
