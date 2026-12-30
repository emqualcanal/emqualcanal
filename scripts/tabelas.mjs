// Posição dos times na tabela de cada campeonato (fonte: classificação pública da ESPN).
// Falhou? Mantém a tabela anterior; nunca derruba a atualização do site.

// Nome do campeonato como aparece no site → código da liga na ESPN.
export const LIGAS = {
  "Campeonato Saudita": "ksa.1",
  "Premier League": "eng.1",
  "Campeonato Inglês": "eng.1",
  "EFL Championship": "eng.2",
  "EFL League One": "eng.3",
  "EFL League Two": "eng.4",
  "Campeonato Espanhol": "esp.1",
  "Segunda Divisão Espanhola": "esp.2",
  "Campeonato Italiano": "ita.1",
  "Série B Italiana": "ita.2",
  "Campeonato Alemão": "ger.1",
  "2. Bundesliga": "ger.2",
  "Campeonato Francês": "fra.1",
  "Ligue 2": "fra.2",
  "Campeonato Português": "por.1",
  "Liga Portugal 2": "por.2",
  "Campeonato Holandês": "ned.1",
  "Campeonato Belga": "bel.1",
  "Süperlig Turca": "tur.1",
  "Campeonato Escocês": "sco.1",
  "Campeonato Argentino": "arg.1",
  "Brasileirão Série A": "bra.1",
  "Brasileirão Série B": "bra.2"
};

const API = "https://site.api.espn.com/apis/v2/sports/soccer";

async function baixar(slug, timeoutMs = 12000) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), timeoutMs);
  try {
    const r = await fetch(`${API}/${slug}/standings`, { signal: ctl.signal, headers: { accept: "application/json" } });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return await r.json();
  } finally {
    clearTimeout(t);
  }
}

// Extrai [{ n: nome, p: posição }] da resposta; null se a liga tiver grupos (não há tabela única).
export function extrair(json) {
  const grupos = json?.children || [];
  if (grupos.length !== 1) return null;
  const entradas = grupos[0]?.standings?.entries || [];
  const stat = (e, nome) => (e.stats || []).find((s) => s.name === nome)?.value;
  const lista = entradas
    .map((e, i) => ({
      n: e.team?.displayName || e.team?.name || "",
      curto: e.team?.shortDisplayName || "",
      rank: Number(stat(e, "rank")) || null,
      pts: Number(stat(e, "points")),
      i
    }))
    .filter((e) => e.n);
  if (lista.length < 4) return null;
  const temRank = lista.every((e) => e.rank);
  lista.sort((a, b) => (temRank ? a.rank - b.rank : a.i - b.i));
  return lista.map((e, k) => ({ n: e.n, c: e.curto && e.curto !== e.n ? e.curto : undefined, p: temRank ? e.rank : k + 1 }));
}

export async function buscarTabelas(anterior = {}) {
  const slugs = [...new Set(Object.values(LIGAS))];
  const porSlug = {};
  const log = [];
  await Promise.all(slugs.map(async (slug) => {
    try {
      const lista = extrair(await baixar(slug));
      if (lista) porSlug[slug] = lista;
      else log.push(`${slug}: sem tabela única`);
    } catch (e) {
      log.push(`${slug}: ${e.message || e}`);
    }
  }));
  const ligas = {};
  let novas = 0, reaproveitadas = 0;
  for (const [nome, slug] of Object.entries(LIGAS)) {
    if (porSlug[slug]) { ligas[nome] = porSlug[slug]; novas++; }
    else if (anterior?.ligas?.[nome]) { ligas[nome] = anterior.ligas[nome]; reaproveitadas++; }
  }
  return { ligas, resumo: `Tabelas: ${slugs.filter((s) => porSlug[s]).length}/${slugs.length} ligas novas (${novas} nomes), ${reaproveitadas} reaproveitadas.`, log };
}
