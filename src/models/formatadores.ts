function doisDigitos(n: number): string {
  return String(n).padStart(2, "0");
}

/** Data de hoje no formato YYYY-MM-DD (fuso local). */
export function hojeISO(): string {
  const d = new Date();
  return `${d.getFullYear()}-${doisDigitos(d.getMonth() + 1)}-${doisDigitos(d.getDate())}`;
}

/** Data e hora atuais no formato YYYY-MM-DDTHH:mm (usado em inputs datetime-local). */
export function agoraISO(): string {
  const d = new Date();
  return `${hojeISO()}T${doisDigitos(d.getHours())}:${doisDigitos(d.getMinutes())}`;
}

export function formatarMoeda(valor: number): string {
  return valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

/** "2026-11-29" -> "29/11/2026" */
export function formatarData(data?: string): string {
  if (!data) return "-";
  const [ano, mes, dia] = data.slice(0, 10).split("-");
  return `${dia}/${mes}/${ano}`;
}

/** "2026-11-29T14:30" -> "29/11/2026 14:30" */
export function formatarDataHora(data?: string): string {
  if (!data) return "-";
  const hora = data.slice(11, 16);
  return hora ? `${formatarData(data)} ${hora}` : formatarData(data);
}

/** Converte um Record de rótulos em opções para o componente Select. */
export function paraOpcoes(rotulos: Record<string, string>): { value: string; label: string }[] {
  return Object.entries(rotulos).map(([value, label]) => ({ value, label }));
}

/** "Ana Souza" -> "AS" */
export function iniciais(nome: string): string {
  const partes = nome.trim().split(/\s+/);
  return ((partes[0]?.[0] ?? "") + (partes.length > 1 ? partes[partes.length - 1][0] : "")).toUpperCase();
}
