/**
 * Backlog do STL Seller: stories e spikes que ainda não estão no Gantt (nem nas
 * filas de Produto/UX) e esperam ser jogadas numa semana de Entregas.
 */
export const SELLER_PROJECT = "STL Seller";

const STORY_OR_SPIKE = /^(story|hist[óo]ria|spike)$/i;
const CLOSED = /^(cancelad[oa]|arquivad[oa]|canceled|cancelled|archived)$/i;

export const isSellerStoryOrSpike = (e) => !!e && e.project === SELLER_PROJECT && STORY_OR_SPIKE.test(String(e.type || "").trim());
export const isSpike = (e) => !!e && /^spike$/i.test(String(e.type || "").trim());
export const isDone = (e) => !!e && (e.status === "Done" || e.stage === "Concluído");
export const isScheduled = (position) => !!position && !!position.roadmapLane && position.startWeek != null;

/** Em aberto, fora do Gantt e fora das filas: o que o Backlog mostra. */
export function isBacklogItem(e, position, queued) {
  if (!isSellerStoryOrSpike(e)) return false;
  if (isDone(e) || CLOSED.test(String(e.status || "").trim())) return false;
  return !isScheduled(position) && !queued;
}

/** Semanas de destino ao jogar um card em Entregas. `endWeek` é a semana (0 = atual)
    em que a barra termina; a última passa das `ahead` semanas mostradas e cai em "Próximas entregas". */
export function deliveryTargets(ahead) {
  const labels = ["Esta semana", "Próxima semana"];
  const out = [];
  for (let w = 0; w <= ahead; w++) out.push({ id: `w${w}`, endWeek: w, label: labels[w] || `Em ${w} semanas` });
  out.push({ id: "later", endWeek: ahead + 1, label: "Depois" });
  return out;
}

/** Semana (relativa à atual) em que a barra começa para terminar em `endWeek`. */
export const startWeekFor = (endWeek, duration = 2) => endWeek - Math.max(1, duration) + 1;
