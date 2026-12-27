// Descobre campeonato, região, rodada e times a partir do título da transmissão.
// Para incluir um campeonato novo, acrescente uma linha em RULES (ou em NAT/STATES).

const norm = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const L = (league, region, flag = null) => ({ league, region, flag });

// Seleções, torneios internacionais e campeonatos, em ordem de prioridade (o primeiro que casar vale).
const RULES = [
  [/copa do mundo sub.?17|mundial sub.?17|fifa u.?17|world cup u.?17/, "Copa do Mundo Sub-17", "Internacional", null],
  [/2\S{0,2} divisao uruguaia|segunda divisao uruguaia|segunda division/, "2ª Divisão Uruguaia", "América do Sul", "uy"],
  [/copa da liga japonesa|levain|j\.? ?league cup/, "Copa da Liga Japonesa", "Ásia", "jp"],
  [/copa da liga peruana/, "Copa da Liga Peruana", "América do Sul", "pe"],
  [/3a divisao italiana|terceira divisao italiana|3 divisao italiana/, "Série C Italiana", "Europa", "it"],
  [/(2|2a|segunda)\S{0,2} divisao holandesa|eerste divisie|keuken kampioen/, "2ª Divisão Holandesa", "Europa", "nl"],
  [/afc champions league (2|two|dois)\b|afc cup/, "AFC Champions League 2", "Ásia", null],
  [/afc champions league|liga dos campeoes da asia/, "AFC Champions League Elite", "Ásia", null],
  [/champions league|liga dos campeoes|uefa champions/, "Champions League", "Europa", "logo-champions-league"],
  [/europa league|liga europa/, "Europa League", "Europa", "logo-europa-league"],
  [/conference league|liga conferencia/, "Conference League", "Europa", "logo-conference-league"],
  [/supercopa da uefa|uefa super cup/, "Supercopa da UEFA", "Europa", "eu"],
  [/youth league/, "UEFA Youth League", "Europa", "eu"],
  [/mundial sub|copa do mundo sub|fifa u-?\d\d|world cup u-?\d\d/, "Mundial Sub-20", "Internacional"],
  [/libertadores/, "Libertadores", "América do Sul"],
  [/sul-?americana|sudamericana/, "Sul-Americana", "América do Sul"],
  [/recopa/, "Recopa Sul-Americana", "América do Sul"],
  [/copa america/, "Copa América", "Internacional"],
  [/eliminatorias/, "Eliminatórias", "Internacional"],
  [/copa do mundo|world cup/, "Copa do Mundo", "Internacional"],
  [/eurocopa|euro 20/, "Eurocopa", "Internacional"],
  [/amistoso|data fifa/, "Amistosos", "Internacional", "logo-amistoso"],
  [/mundial de clubes|club world cup/, "Mundial de Clubes", "Internacional"],
  [/\bwsl\b|women.?s super league/, "Campeonato Inglês", "Europa", "gb-eng"],
  [/premier league/, "Campeonato Inglês", "Europa", "gb-eng"],
  [/\bfa cup\b|copa da inglaterra/, "Copa da Inglaterra", "Europa", "gb-eng"],
  [/carabao|efl cup|copa da liga inglesa/, "Copa da Liga Inglesa", "Europa", "gb-eng"],
  [/concacaf.*championship|championship.*concacaf/, "Concacaf Championship", "América do Norte", "logo-concacaf"],
  [/\bchampionship\b/, "EFL Championship", "Europa", "gb-eng"],
  [/copa del rey|copa do rei/, "Copa do Rei", "Europa", "es"],
  [/segunda divisao espanhola|\bla ?liga 2\b|hypermotion|segunda division/, "Segunda Divisão Espanhola", "Europa", "es"],
  [/\bla ?liga\b|campeonato espanhol/, "Campeonato Espanhol", "Europa", "es"],
  [/\b2\.? ?bundesliga|bundesliga 2(?![\d/])/, "2. Bundesliga", "Europa", "de"],
  [/\bdfb\b|copa da alemanha/, "Copa da Alemanha", "Europa", "de"],
  [/bundesliga|campeonato alemao/, "Campeonato Alemão", "Europa", "de"],
  [/ligue 2/, "Ligue 2", "Europa", "fr"],
  [/coupe de france|copa da franca/, "Copa da França", "Europa", "fr"],
  [/ligue 1|campeonato frances/, "Campeonato Francês", "Europa", "fr"],
  [/taca de portugal|copa de portugal/, "Taça de Portugal", "Europa", "pt"],
  [/taca da liga/, "Taça da Liga", "Europa", "pt"],
  [/liga portugal 2(?!\d)|segunda liga/, "Liga Portugal 2", "Europa", "pt"],
  [/liga portugal|primeira liga|campeonato portugues|liga betclic|liga bwin/, "Campeonato Português", "Europa", "pt"],
  [/eredivisie/, "Campeonato Holandês", "Europa", "nl"],
  [/superliga suica|swiss super league|super league suica/, "Superliga Suíça", "Europa", "ch"],
  [/superliga serv|superliga da servia|serbian superliga|super liga srbije/, "Superliga Sérvia", "Europa", "rs"],
  [/super ?lig(?!a)|campeonato turco/, "Süperlig Turca", "Europa", "tr"],
  [/\bmls\b|major league soccer/, "MLS", "América do Norte", "us"],
  [/liga mx|campeonato mexicano|america-mex|\bunam\b|\bpumas\b|\bchivas\b|cruz azul|rayados|pachuca|santos laguna|\bxolos\b|\btoluca\b|\bnecaxa\b|club leon|\bqueretaro\b|mazatlan fc/, "Campeonato Mexicano", "América do Norte", "mx"],
  [/concacaf central american cup|copa centroamericana|central american cup/, "Concacaf Central American Cup", "América do Norte", "logo-concacaf"],
  [/concacaf/, "Concacaf", "América do Norte", "logo-concacaf"],
  [/\bnwsl\b/, "NWSL", "Feminino", "us"],
  [/saudi pro league|roshn|campeonato saudita/, "Campeonato Saudita", "Ásia", "sa"],
  [/\bj-?league\b|\bj1 league\b/, "J-League", "Ásia", "jp"],
  [/eliteserien|tippeligaen/, "Campeonato Norueguês", "Europa", "no"],
  [/allsvenskan/, "Campeonato Sueco", "Europa", "se"],
  [/superligaen|superliga dinamarquesa/, "Campeonato Dinamarquês", "Europa", "dk"],
  [/ekstraklasa/, "Campeonato Polonês", "Europa", "pl"],
  [/jupiler|pro league belga/, "Campeonato Belga", "Europa", "be"],
  [/scottish premiership|premiership escocesa/, "Campeonato Escocês", "Europa", "gb-sct"],
  [/fortuna liga|chance liga|campeonato tcheco/, "Campeonato Tcheco", "Europa", "cz"],
  [/eerste divisie/, "Eerste Divisie", "Europa", "nl"],
  [/\bleague one\b/, "EFL League One", "Europa", "gb-eng"],
  [/\bleague two\b/, "EFL League Two", "Europa", "gb-eng"],
  [/copa argentina/, "Copa Argentina", "América do Sul", "ar"],
  [/liga profesional|liga argentina/, "Campeonato Argentino", "América do Sul", "ar"],
  [/betplay|liga dimayor|categoria primera a/, "Campeonato Colombiano", "América do Sul", "co"],
  [/\bk-?league\b/, "Campeonato Coreano", "Ásia", "kr"],
  [/chinese super league|superliga chinesa/, "Campeonato Chinês", "Ásia", "cn"],
  [/\ba-?league\b/, "Campeonato Australiano", "Ásia", "au"]
];

// "Campeonato <nacionalidade>": adjetivo sem acento → [nome, região, bandeira]
const NAT = {
  holandes: ["Holandês", "Europa", "nl"], belga: ["Belga", "Europa", "be"], turco: ["Turco", "Europa", "tr"],
  escoces: ["Escocês", "Europa", "gb-sct"], grego: ["Grego", "Europa", "gr"], russo: ["Russo", "Europa", "ru"],
  ucraniano: ["Ucraniano", "Europa", "ua"], suico: ["Suíço", "Europa", "ch"], austriaco: ["Austríaco", "Europa", "at"],
  dinamarques: ["Dinamarquês", "Europa", "dk"], sueco: ["Sueco", "Europa", "se"], noruegues: ["Norueguês", "Europa", "no"],
  polones: ["Polonês", "Europa", "pl"], tcheco: ["Tcheco", "Europa", "cz"], croata: ["Croata", "Europa", "hr"],
  servio: ["Sérvio", "Europa", "rs"], romeno: ["Romeno", "Europa", "ro"], hungaro: ["Húngaro", "Europa", "hu"],
  ingles: ["Inglês", "Europa", "gb-eng"], espanhol: ["Espanhol", "Europa", "es"], italiano: ["Italiano", "Europa", "it"],
  alemao: ["Alemão", "Europa", "de"], frances: ["Francês", "Europa", "fr"], portugues: ["Português", "Europa", "pt"],
  mexicano: ["Mexicano", "América do Norte", "mx"], americano: ["Americano", "América do Norte", "us"],
  canadense: ["Canadense", "América do Norte", "ca"],
  argentino: ["Argentino", "América do Sul", "ar"], chileno: ["Chileno", "América do Sul", "cl"],
  uruguaio: ["Uruguaio", "América do Sul", "uy"], colombiano: ["Colombiano", "América do Sul", "co"],
  paraguaio: ["Paraguaio", "América do Sul", "py"], equatoriano: ["Equatoriano", "América do Sul", "ec"],
  peruano: ["Peruano", "América do Sul", "pe"], boliviano: ["Boliviano", "América do Sul", "bo"],
  venezuelano: ["Venezuelano", "América do Sul", "ve"],
  saudita: ["Saudita", "Ásia", "sa"], japones: ["Japonês", "Ásia", "jp"], chines: ["Chinês", "Ásia", "cn"],
  coreano: ["Coreano", "Ásia", "kr"], catari: ["Catari", "Ásia", "qa"], iraniano: ["Iraniano", "Ásia", "ir"],
  indiano: ["Indiano", "Ásia", "in"], australiano: ["Australiano", "Ásia", "au"],
  egipcio: ["Egípcio", "África", "eg"], marroquino: ["Marroquino", "África", "ma"], "sul-africano": ["Sul-Africano", "África", "za"]
};
// "Liga da <país>": país sem acento → adjetivo de NAT
const COUNTRY = {
  australia: "australiano", holanda: "holandes", belgica: "belga", turquia: "turco", escocia: "escoces",
  grecia: "grego", russia: "russo", ucrania: "ucraniano", suica: "suico", austria: "austriaco",
  dinamarca: "dinamarques", suecia: "sueco", noruega: "noruegues", polonia: "polones", mexico: "mexicano",
  japao: "japones", china: "chines", coreia: "coreano", argentina: "argentino", chile: "chileno",
  uruguai: "uruguaio", colombia: "colombiano", paraguai: "paraguaio", equador: "equatoriano", peru: "peruano",
  bolivia: "boliviano", venezuela: "venezuelano", eua: "americano", egito: "egipcio", marrocos: "marroquino",
  portugal: "portugues", espanha: "espanhol", italia: "italiano", alemanha: "alemao", franca: "frances",
  inglaterra: "ingles"
};

const CONCACAF_TEAMS = /\b(eua|estados unidos|usa|mexico|canada|costa rica|panama|jamaica|honduras|haiti|el salvador|guatemala|suriname|trinidad|curacao|nicaragua|cuba|republica dominicana|bermudas|guiana|granada|santa lucia)\b/;

// Copas e taças estaduais que NÃO são o campeonato estadual principal.
const SPECIFIC = [
  [/taca fares lopes|copa fares lopes|fares lopes/, "Taça Fares Lopes"],
  [/taca guanabara/, "Taça Guanabara"], [/taca rio\b/, "Taça Rio"],
  [/copinha|copa sao paulo de futebol junior/, "Copinha"],
  [/copa fpf|copa paulista/, "Copa Paulista"],
  [/taca farroupilha/, "Taça Farroupilha"], [/copa fgf/, "Copa FGF"],
  [/taca minas|taca inconfidencia/, "Taça Minas"], [/taca belo horizonte/, "Taça Belo Horizonte"],
  [/copa espirito santo/, "Copa Espírito Santo"], [/copa rio\b/, "Copa Rio"]
];

// Divisão do estadual: "Série A2", "Série A3", "Série B", "Segunda Divisão", "Módulo II".
function stateDivision(n) {
  if (/serie\s*b1\b|\bb1\b/.test(n)) return " Série B1 (3ª divisão)";
  if (/serie\s*b2\b|\bb2\b/.test(n)) return " Série B2 (4ª divisão)";
  const m = n.match(/serie\s*(a2|a3|b|c)\b|\b(a2|a3)\b/);
  if (m) return ` Série ${(m[1] || m[2]).toUpperCase()}`;
  if (/segunda divisao|2a divisao|modulo ii|modulo 2/.test(n)) return " Segunda Divisão";
  if (/terceira divisao|3a divisao/.test(n)) return " Terceira Divisão";
  return "";
}

// Categoria de base: "Sub-20", "U-20", "Under 20".
function ageOf(n) {
  const m = n.match(/\bsub[\s-]?(\d{2})\b/) || n.match(/\bu[\s-]?(\d{2})\b/) || n.match(/\bunder[\s-]?(\d{2})\b/);
  return m ? `Sub-${m[1]}` : /copinha|futebol junior/.test(n) ? "Sub-20" : null;
}

// Campeonatos estaduais do Brasil
const STATES = [
  [/paulist(a|ao)\b/, "Paulista"], [/carioca|cariocao/, "Carioca"], [/\bmineiro\b/, "Mineiro"],
  [/\bgaucho\b|gauchao/, "Gaúcho"], [/paranaense/, "Paranaense"], [/pernambucano/, "Pernambucano"],
  [/baiano/, "Baiano"], [/cearense/, "Cearense"], [/catarinense/, "Catarinense"], [/goiano/, "Goiano"],
  [/capixaba/, "Capixaba"], [/paraense/, "Paraense"], [/maranhense/, "Maranhense"], [/potiguar/, "Potiguar"],
  [/paraibano/, "Paraibano"], [/alagoano/, "Alagoano"], [/sergipano/, "Sergipano"],
  [/sul-?mato-?grossense/, "Sul-Mato-Grossense"], [/\bmato-?grossense/, "Mato-Grossense"],
  [/amazonense/, "Amazonense"], [/piauiense/, "Piauiense"], [/brasiliense|candangao/, "Brasiliense"]
];

// "Liga <adjetivo feminino>" → chave de NAT (ex.: "Liga Checa", "Liga Grega")
const FEM = {
  tcheca: ["tcheco", "Tcheca"], checa: ["tcheco", "Checa"], grega: ["grego", "Grega"], belga: ["belga", "Belga"],
  turca: ["turco", "Turca"], escocesa: ["escoces", "Escocesa"], polonesa: ["polones", "Polonesa"], russa: ["russo", "Russa"],
  ucraniana: ["ucraniano", "Ucraniana"], suica: ["suico", "Suíça"], austriaca: ["austriaco", "Austríaca"],
  dinamarquesa: ["dinamarques", "Dinamarquesa"], sueca: ["sueco", "Sueca"], norueguesa: ["noruegues", "Norueguesa"],
  croata: ["croata", "Croata"], servia: ["servio", "Sérvia"], romena: ["romeno", "Romena"], hungara: ["hungaro", "Húngara"],
  mexicana: ["mexicano", "Mexicana"], argentina: ["argentino", "Argentina"], chilena: ["chileno", "Chilena"],
  uruguaia: ["uruguaio", "Uruguaia"], colombiana: ["colombiano", "Colombiana"], paraguaia: ["paraguaio", "Paraguaia"],
  equatoriana: ["equatoriano", "Equatoriana"], peruana: ["peruano", "Peruana"], boliviana: ["boliviano", "Boliviana"],
  venezuelana: ["venezuelano", "Venezuelana"], japonesa: ["japones", "Japonesa"], chinesa: ["chines", "Chinesa"],
  coreana: ["coreano", "Coreana"], australiana: ["australiano", "Australiana"], egipcia: ["egipcio", "Egípcia"],
  marroquina: ["marroquino", "Marroquina"], americana: ["americano", "Americana"], portuguesa: ["portugues", "Portuguesa"],
  espanhola: ["espanhol", "Espanhola"], italiana: ["italiano", "Italiana"], alema: ["alemao", "Alemã"],
  francesa: ["frances", "Francesa"], inglesa: ["ingles", "Inglesa"]
};

// "Copa <estado>" (Copa Paraná, Copa Ceará…): chave sem acento → nome
const STATE_CUPS = {
  parana: "Paraná", ceara: "Ceará", pernambuco: "Pernambuco", rio: "Rio", "espirito santo": "Espírito Santo",
  "santa catarina": "Santa Catarina", goias: "Goiás", alagoas: "Alagoas", bahia: "Bahia", amazonas: "Amazonas",
  minas: "Minas", para: "Pará", maranhao: "Maranhão", paraiba: "Paraíba", piaui: "Piauí",
  "rio grande do norte": "Rio Grande do Norte", "rio grande do sul": "Rio Grande do Sul", sergipe: "Sergipe",
  "mato grosso do sul": "Mato Grosso do Sul", "mato grosso": "Mato Grosso", tocantins: "Tocantins", acre: "Acre",
  amapa: "Amapá", rondonia: "Rondônia", roraima: "Roraima", "distrito federal": "Distrito Federal",
  "sao paulo": "São Paulo", paulista: "Paulista", fpf: "FPF", fares: "Fares Lopes", "fares lopes": "Fares Lopes"
};

// Nome de campeonato vindo do próprio título (quando nenhuma regra conhece o torneio).
const LEAGUE_WORD = /\b(copa|liga|campeonato|supercopa|taca|torneio|trofeu|superliga|league|cup|divisao|serie [a-d])\b/;
function genericLeague(raw) {
  const parts = raw.replace(/\([^)]*\)/g, " ").split(/\s*\|\s*|\s+[-–—]\s+|:\s+|\s+I\s+/);
  for (const part of parts) {
    const p = part.trim();
    const pn = norm(p);
    if (!LEAGUE_WORD.test(pn)) continue;
    if (/\s(x|×|vs\.?)\s|\d\s?[x×]\s?\d/.test(pn)) continue;       // é um confronto, não o nome do torneio
    if (/ao vivo|com imagens|transmissao|canal |rodada|^\W*final\W*$/.test(pn)) continue;
    const name = p.replace(/\b20\d\d(\/\d\d)?\b/g, "").replace(/\b\d\d\/\d\d\b/g, "").replace(/\s+/g, " ").replace(/^[\s\-–—:]+|[\s\-–—:]+$/g, "");
    if (name.length >= 4 && name.length <= 40) return name;
  }
  return null;
}

function baseLeague(raw, n) {
  const nl = n.split(/\s*\|\s*|\s+[-–—]\s+|:\s+/).filter((x) => !/\s(x|vs\.?)\s|\d\s?x\s?\d/.test(x)).join(" | "); // título sem os confrontos (nomes de seleções não contam)
  // Liga das Nações: UEFA (Europa) ou CONCACAF (América do Norte). Sem a sigla, decide pelas seleções.
  if (/liga das nacoes|nations league/.test(n)) {
    if (/concacaf/.test(n) || (!/uefa|europa/.test(n) && CONCACAF_TEAMS.test(n))) return L("Liga das Nações da CONCACAF", "América do Norte", "logo-concacaf");
    return L("Liga das Nações da UEFA", "Europa", "eu");
  }
  const ital = /ital|calcio/.test(nl);
  const accentSerie = raw.match(/s\u00e9rie\s*([abcd])\b/i);   // "Série B" (Brasil)
  const plainSerie = raw.match(/\bserie\s*([abc])\b/i);        // "Serie B" (Itália)

  if (/copa do brasil/.test(n)) return L("Copa do Brasil", "Brasil", "br");
  if (/copa do nordeste/.test(n)) return L("Copa do Nordeste", "Brasil", "br");
  if (/copa verde/.test(n)) return L("Copa Verde", "Brasil", "br");
  if (/maria bonita/.test(n)) return L("Copa Maria Bonita", "Feminino", "br");
  if (/supercopa do brasil|supercopa rei/.test(n)) return L("Supercopa do Brasil", "Brasil", "br");

  if (!ital && (/brasileir|campeonato brasileiro/.test(n) || accentSerie)) {
    const letter = (accentSerie?.[1] || n.match(/serie\s*([abcd])\b/)?.[1] || "a").toUpperCase();
    return L(`Brasileirão Série ${letter}`, "Brasil", letter === "A" || letter === "B" ? `logo-brasileirao-${letter.toLowerCase()}` : "br");
  }
  if (/coppa italia|copa da italia/.test(n)) return L("Copa da Itália", "Europa", "it");
  if (ital || (plainSerie && !/brasileir/.test(n))) {
    const letter = (n.match(/serie\s*([abc])\b/)?.[1] || "a").toUpperCase();
    if (letter === "A") return L("Campeonato Italiano", "Europa", "it");
    return L(`Série ${letter} Italiana`, "Europa", "it");
  }

  // Torneios específicos de um estado, antes do nome genérico do estadual.
  for (const [re, name] of SPECIFIC) {
    if (re.test(n)) return L(name, "Brasil", "br");
  }
  for (const [re, name] of STATES) {
    if (re.test(n)) return L(`Campeonato ${name}${stateDivision(n)}`, "Brasil", "br");
  }
  for (const [re, name, region, flag] of RULES) {
    if (re.test(n)) return L(name, region, flag ?? null);
  }

  const stateCup = n.match(/copa\s+(?:do |de |da |dos |das )?(rio grande do norte|rio grande do sul|mato grosso do sul|mato grosso|espirito santo|santa catarina|distrito federal|sao paulo|fares lopes|parana|ceara|pernambuco|rio|goias|alagoas|bahia|amazonas|minas|para|maranhao|paraiba|piaui|sergipe|tocantins|acre|amapa|rondonia|roraima|paulista|fpf|fares)\b/)?.[1];
  if (stateCup) return L(`Copa ${STATE_CUPS[stateCup]}`, "Brasil", "br");
  const femAdj = n.match(/(?:liga|campeonato)\s+(?:de\s+)?([a-z]+)/)?.[1];
  if (femAdj && FEM[femAdj]) {
    const [key, disp] = FEM[femAdj];
    return L(`Campeonato ${NAT[key][0]}`, NAT[key][1], NAT[key][2]);
  }
  const adj = n.match(/campeonato\s+([a-z-]+)/)?.[1];
  if (adj && NAT[adj]) return L(`Campeonato ${NAT[adj][0]}`, NAT[adj][1], NAT[adj][2]);
  const country = n.match(/liga d[aeo]s?\s+([a-z]+)/)?.[1];
  if (country && COUNTRY[country]) {
    const [name, region, flag] = NAT[COUNTRY[country]];
    return L(`Campeonato ${name}`, region, flag);
  }
  const g = genericLeague(raw);
  if (g) return L(pretty(g), "Outros");
  return L("Outros campeonatos", "Outros");
}

const FEMININE_NAME = /^(Concacaf Championship|Copa|Taça|Supercopa|Champions League|Liga|Libertadores|Sul-Americana|Recopa|Eurocopa)/;

// Nomes de exibição (iguais aos da arte do EQC). Só valem para o futebol masculino.
const ALIAS = { "Campeonato Inglês": "Premier League", "Campeonato Australiano": "Liga Australiana" };

export function leagueOf(title) {
  const n = norm(title);
  let r = baseLeague(title, n);
  if (/feminin|femenin|women|\bnwsl\b|\bwsl\b/.test(n)) {
    if (r.league !== "NWSL" && r.league !== "Copa Maria Bonita") {
      if (r.region === "Outros") r.league = "Futebol feminino";
      else if (r.league.startsWith("Brasileirão")) r.league = "Brasileirão Feminino";
      else r.league += FEMININE_NAME.test(r.league) ? " Feminina" : " Feminino";
    }
    r.region = "Feminino";
  } else if (ALIAS[r.league]) {
    r.league = ALIAS[r.league];
  }
  const age = ageOf(n);
  if (age) {
    r.age = age;
    if (r.league === "Brasileirão Série A" && !/serie\s*a\b/.test(n)) r.league = "Brasileirão";
    if (!norm(r.league).includes(norm(age)) && r.league !== "Copinha") r.league = `${r.league} ${age}`;
  }
  return r;
}

export function roundOf(title) {
  const n = norm(title);
  const m = n.match(/(\d+)\s*[aªº°]?\s*rodada/) || n.match(/rodada\s*(\d+)/);
  if (m) return `${m[1]}ª rodada`;
  if (/ultima rodada/.test(n)) return "Última rodada";
  if (/quartas de final/.test(n)) return "Quartas de final";
  if (/oitavas de final/.test(n)) return "Oitavas de final";
  if (/semifinal|semifinais/.test(n)) return "Semifinal";
  if (/\bfinal\b/.test(n)) return "Final";
  return null;
}

// Siglas que devem continuar em maiúsculas quando o título vem todo em caixa alta.
const ACR = new Set(["PSV", "PSG", "AC", "FC", "SC", "RB", "JC", "CRB", "CSA", "ABC", "EC", "AS", "SS", "SSD",
  "FK", "SK", "BK", "IF", "FF", "VVV", "NEC", "AZ", "CD", "UD", "CF", "RCD", "RC", "SD", "SV", "TSG", "VFB",
  "VFL", "FSV", "RSC", "KRC", "OGC", "LOSC", "LAFC", "NYCFC", "AEK", "PAOK", "KAA", "KV", "IFK", "AIK", "HJK", "GIF", "IK", "BK", "FCSB", "LASK", "USA", "UNAM", "MEX"]);
const LOWER = new Set(["de", "da", "do", "dos", "das", "di", "del", "la", "le", "el", "y", "e", "du", "van", "von", "der", "den"]);

function pretty(s) {
  s = s.replace(/\s+/g, " ").trim();
  if (s !== s.toUpperCase() || s === s.toLowerCase()) return s;
  return s.split(" ").map((w, i) => {
    if (ACR.has(w)) return w;
    const lw = w.toLowerCase();
    if (i > 0 && LOWER.has(lw)) return lw;
    return lw
      .replace(/(^|[-.])(\p{L})/gu, (m, a, b) => a + b.toUpperCase())
      .replace(/(\p{L}+)(['’])(\p{L})/gu, (m, a, q, b) => a + q + (a.length <= 2 ? b.toUpperCase() : b));
  }).join(" ");
}

// Extrai "Time A x Time B". Se o título tiver mais de um confronto, ou nomes longos demais, devolve null.
export function teamsOf(title) {
  const clean = title.replace(/\([^)]*\)/g, " ").replace(/\[[^\]]*\]/g, " ");
  const parts = clean.split(/\s*\|\s*|\s*[-–—]\s+|:\s+|\s+I\s+/);
  const found = [];
  for (const p of parts) {
    const m = p.match(/^\s*(.+?)\s+(?:x|×|vs\.?|versus|\u{1F19A})\s+(.+?)\s*$/iu) || p.match(/^\s*(.+?)\s+\d+\s*[x×]\s*\d+\s+(.+?)\s*$/i);
    if (m) found.push([m[1], m[2]]);
  }
  if (found.length < 1 || found.length > 2) return { home: null, away: null };
  const NOISE = /\s+(?:ao vivo|com imagens|e com imagens|(?:e )?com narra[çc][ãa]o|transmiss[ãa]o)\b.*$/iu;
  const ok = (t) => t && t.split(/\s+/).length <= 4 && t.length <= 36;
  const fix = (pair) => pair
    .map((t) => t.replace(NOISE, "").replace(/^\s*ao vivo\s*[:\-–]?\s*/iu, ""))
    .map((t) => t.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, ""));
  const [a, b] = fix(found[0]);
  if (!(ok(a) && ok(b))) return { home: null, away: null };
  const TYPO = (t) => t.replace(/monchenglabach/i, "Mönchengladbach"); // grafia errada comum nos títulos
  const res = { home: TYPO(pretty(a)), away: TYPO(pretty(b)) };
  if (found.length === 2) { // transmissão de dois jogos no mesmo título (ex.: "A x B I C x D")
    const [c, d] = fix(found[1]);
    if (ok(c) && ok(d)) { res.home2 = TYPO(pretty(c)); res.away2 = TYPO(pretty(d)); }
  }
  return res;
}

// Nomes que os canais abreviam e que só fazem sentido dentro de um campeonato (evita escudo de outro time).
const TEAM_BY_LEAGUE = [
  [/para[ií]ba|paraibano/i, { esporte: "Esporte de Patos", nacional: "Nacional de Patos" }],
  [/s[eé]rie b/i, { athletic: "Athletic-MG", operario: "Operário-PR" }],
];
export function teamFix(league, name) {
  const map = TEAM_BY_LEAGUE.find(([re]) => re.test(league || ""))?.[1];
  if (!map || !name) return name;
  const k = name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
  return map[k] || name;
}

// Plano B: quando o título não diz o campeonato, descobre pelos times (as duas equipes têm que ser da mesma liga).
const TEAM_LEAGUES = [
  ["Campeonato Francês", "Europa", "fr", "paris saint germain|psg|marseille|olympique de marseille|lyon|olympique lyonnais|monaco|monaco|lille|nice|lens|rc lens|rennes|brest|nantes|toulouse|strasbourg|lorient|le havre|auxerre|angers|paris fc|le mans|metz"],
  ["Campeonato Inglês", "Europa", "gb-eng", "arsenal|chelsea|liverpool|manchester city|man city|manchester united|man united|tottenham|newcastle|aston villa|west ham|brighton|fulham|crystal palace|everton|brentford|nottingham forest|nottm forest|bournemouth|wolverhampton|wolves|leeds|sunderland|burnley"],
  ["Campeonato Espanhol", "Europa", "es", "real madrid|barcelona|atletico de madrid|atletico madrid|sevilla|real sociedad|villarreal|athletic club|athletic bilbao|valencia|betis|real betis|celta de vigo|celta|getafe|osasuna|girona|mallorca|rayo vallecano|alaves|espanyol|levante|elche|oviedo|real oviedo"],
  ["Campeonato Italiano", "Europa", "it", "juventus|inter de milao|inter|milan|ac milan|napoli|roma|lazio|atalanta|fiorentina|bologna|torino|udinese|genoa|cagliari|lecce|parma|como|como 1907|verona|hellas verona|sassuolo|cremonese|pisa|monza|frosinone"],
  ["Campeonato Alemão", "Europa", "de", "bayern|bayern de munique|fc bayern|borussia dortmund|dortmund|bayer leverkusen|leverkusen|rb leipzig|leipzig|eintracht frankfurt|e frankfurt|frankfurt|freiburg|stuttgart|hoffenheim|wolfsburg|werder bremen|bremen|union berlin|augsburg|mainz|mainz 05|borussia m gladbach|gladbach|monchengladbach|koln|heidenheim|st pauli|hamburgo|hamburger sv"],
];
const _tn = (x) => norm(String(x || "")).replace(/[^a-z0-9]+/g, " ").trim();
function leagueByTeams(a, b) {
  const x = _tn(a), y = _tn(b);
  if (!x || !y) return null;
  for (const [league, region, flag, list] of TEAM_LEAGUES) {
    const set = new Set(list.split("|"));
    if (set.has(x) && set.has(y)) return L(league, region, flag);
  }
  return null;
}
export function classify(title) {
  const r = { ...leagueOf(title), round: roundOf(title), ...teamsOf(title) };
  if (r.league === "Outros campeonatos" && r.home && r.away) {
    const t = leagueByTeams(r.home, r.away);
    if (t) { r.league = ALIAS[t.league] || t.league; r.region = t.region; r.flag = t.flag; }
  }
  for (const f of ["home", "away", "home2", "away2"]) if (r[f]) r[f] = teamFix(r.league, r[f]);
  return r;
}
