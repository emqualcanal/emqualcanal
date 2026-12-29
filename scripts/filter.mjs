// Mesma lógica de filtro da extensão do Chrome, com algumas proteções a mais.
const norm = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Todas as palavras da lista que aparecem inteiras no texto.
function findMatches(text, words) {
  return (words || []).filter((w) => {
    const k = norm((w || "").trim());
    if (!k) return false;
    return new RegExp(`(?:^|[^a-z0-9])${escapeRegex(k)}(?:[^a-z0-9]|$)`).test(text);
  });
}

// "Time A x Time B", "Time A vs Time B", "Time A 2x1 Time B"
const MATCHUP = /\s(x|×|vs\.?|versus|\u{1F19A})\s|\d\s?[x×]\s?\d/u;

// Palavras sempre ignoradas, além das do config.json.
// Outras modalidades e conteúdos que não são a transmissão ao vivo de uma partida de futebol.
const ALWAYS_EXCLUDE = [
  // futsal e futebol de salão
  "futsal", "futebol de salao", "lnf", "liga nacional de futsal",
  // futebol de areia / praia
  "areia", "futebol de praia", "futebol praia", "futbol playa", "futbol de playa", "beach soccer", "beach football", "beachsoccer", "beach", "praia", "playa",
  // competições barradas
  "taca parana", "suburbana", "campeonato suburbano",
  // futebol americano e basquete
  "nfl", "futebol americano", "ncaa", "super bowl", "nba", "wnba", "nbb", "basquete",
  // vôlei e outras modalidades
  "volei", "voleibol", "futevolei", "levantou cortou", "levantou, cortou", "superliga feminina", "superliga masculina",
  "handebol", "tenis", "tenista", "federer", "joao fonseca", "encontro de geracoes", "nadal", "djokovic", "alcaraz", "sinner", "copa davis", "davis cup", "billie jean king", "atp", "wta", "roland garros", "wimbledon", "us open", "australian open", "rugby", "beisebol", "mlb", "nhl", "hoquei", "ufc", "mma", "boxe",
  // esportes eletrônicos
  "cblol", "league of legends", "valorant", "free fire", "counter-strike", "cs2", "esports", "e-sports",
  // programas, bastidores e conteúdo que não é a partida
  "geral cazetv", "geral caze", "cazetv geral", "jogo aberto", "podcast", "programa", "linha de passe",
  "coletiva", "entrevista", "bastidores", "melhores momentos", "compacto", "compactos", "mercado da bola", "panela", "panela sportv", "preparacao da selecao", "aquecimento", "jogo completo", "partida completa", "jogo na integra", "reprise", "replay",
  // talk shows, treinos e conversas (ex.: "SELEÇÃO TREINA... | Denilson Show")
  "show", "treina", "treinam", "treinamento", "treino", "resenha", "debate", "mesa redonda", "bate papo", "bate-papo",
  "react", "reacao", "pre jogo", "pre-jogo", "pos jogo", "pos-jogo", "denilson", "debatem", "discutem", "opinam",
  // torneios de fut7/society e de criadores de conteúdo
  "pelada", "racha", "rachao", "cazetv fc", "caze tv fc", "fut7", "fut 7", "futebol 7", "futebol society", "society",
  // programas de canais de esporte (ESPN Brasil etc.)
  "futebol no mundo", "f show", "fshow", "sportscenter", "espn fc", "bola da vez", "fim de papo", "resenha espn"
];

// Palavras que só descartam se o título NÃO indicar que é um jogo de verdade (ex.: "Jogo-treino: A x B", amistoso).
const GAME_TRAINING = /\b(jogo[ -]treino|amistoso)\b/;

// Palavras que só descartam a live quando o título NÃO diz que ela é com imagens
// (ex.: "AO VIVO COM IMAGENS: A x B E NARRAÇÃO EM PORTUGUÊS" é a transmissão oficial).
const SOFT = new Set(["narracao", "comentando", "comentarios"]);

// Se a descrição do vídeo falar duas vezes ou mais de outra modalidade, a live é descartada.
const DESC_SPORTS = [
  [/\bvolei(?:bol)?\b/g, "vôlei"], [/\bbasquete\b/g, "basquete"], [/\bfutsal\b/g, "futsal"],
  [/\b(?:nfl|futebol americano)\b/g, "futebol americano"], [/\bhandebol\b/g, "handebol"]
];

// null = passa no filtro; texto = motivo de ter sido descartada.
// Canais cujas lives são quase sempre programas de estúdio: só entram se o título disser "com imagens".
const IMAGES_ONLY = ["espn brasil"];

// Nesses canais, estas competições são transmitidas de verdade (com imagens), mesmo que o título não diga "com imagens".
// Pode ser ampliada no config.json em "imagesOnlyAllow". O título ainda precisa ter "Time x Time".
const IMAGES_ONLY_ALLOW = ["liga portugal", "campeonato portugues", "primeira liga de portugal", "liga betclic"];

export function filterReason(title, cfg, description = "", channel = "", allowImagesOnly = false) {
  const t = norm(title);
  const withImages = /\bcom imagens?\b/.test(t) && !/\bsem imagens?\b/.test(t);
  if (!withImages && !allowImagesOnly && [...IMAGES_ONLY, ...(cfg.imagesOnlyChannels || [])].some((c) => norm(channel).includes(norm(c)))) {
    const liberada = findMatches(t, [...IMAGES_ONLY_ALLOW, ...(cfg.imagesOnlyAllow || [])]).length > 0 && MATCHUP.test(t);
    if (!liberada) return "canal de programas: só entra com “com imagens” no título";
  }
  const hits = findMatches(t, [...ALWAYS_EXCLUDE, ...(cfg.excludeKeywords || [])])
    .filter((w) => !(withImages && SOFT.has(norm(w.trim()))))
    .filter((w) => !(/^treino$/.test(norm(w.trim())) && GAME_TRAINING.test(t)));
  if (hits.length) return `contém “${hits[0].trim()}”`;
  // categorias de base sub-17/15/13: só passa a Copa do Mundo
  const tb = `${t} ${norm(String(description || "").slice(0, 400))}`;
  if (/(?:^|[^a-z0-9])(?:sub|u|under)[\s-]?(?:23|17|15|13)(?:[^a-z0-9]|$)/.test(tb) && !/copa do mundo|mundial|world cup|fifa/.test(tb)) return "categoria de base sub-23/17/15/13";
  const matchup = MATCHUP.test(t);
  if (cfg.requireMatchup && !matchup) return "título sem “Time x Time”";
  if (cfg.requireKeyword && !matchup &&
      !cfg.keywords.some((k) => k.trim() && t.includes(norm(k.trim())))) {
    return "sem palavra-chave de futebol";
  }
  const d = norm(description || "");
  for (const [re, label] of DESC_SPORTS) {
    if ((d.match(re) || []).length >= 2) return `descrição fala de ${label}`;
  }
  return null;
}

// Competições com datas conhecidas: uma live agendada FORA das janelas é replay de edição antiga
// (ex.: Canal GOL Brasil reprisando jogos da Libertadores Sub-20 meses depois do fim do torneio).
// As janelas ficam em config.json, em "competitionWindows". Datas em horário de Brasília, "AAAA-MM-DD".
// "marginDays" (padrão 1) alarga cada janela dos dois lados para cobrir fuso horário e mudanças de agenda.
const BRT_MS = 3 * 3600000;
const ymdBrt = (iso) => new Date(Date.parse(iso) - BRT_MS).toISOString().slice(0, 10);
export function windowReason(title, whenIso, cfg) {
  if (!whenIso || !Number.isFinite(Date.parse(whenIso))) return null;
  const t = norm(title);
  const day = ymdBrt(whenIso);
  for (const c of cfg.competitionWindows || []) {
    const hit = (c.match || []).some((re) => new RegExp(re).test(t));
    if (!hit) continue;
    const margin = (c.marginDays ?? 1) * 86400000;
    const dentro = (c.windows || []).some(([ini, fim]) =>
      Date.parse(day) >= Date.parse(ini) - margin && Date.parse(day) <= Date.parse(fim) + margin);
    if (!dentro) return `fora do período de ${c.name} (replay de edição antiga)`;
  }
  return null;
}
