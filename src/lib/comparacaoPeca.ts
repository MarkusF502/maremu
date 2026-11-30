import { apiFetch } from './api';
import type { PercentisMercado } from './mercado';

/**
 * Comparação por peça: GET /api/mercado/pecas-comparaveis?produto_id=…
 *
 * A IA escolhe, numa lista anônima de peças reais de catálogo, as
 * comparáveis à peça do lojista; a API calcula a faixa. Cada peça traz só
 * descrição, preço e justificativa: nunca loja nem identificador.
 */
export type PecaComparavel = {
  descricao: string;
  preco: number;
  justificativa: string;
};

export type PecasComparaveisDisponivel = {
  disponivel: true;
  n_pecas: number;
  n_lojas: number;
  preco: PercentisMercado;
  pecas: PecaComparavel[];
};

export type PecasComparaveisResposta =
  | PecasComparaveisDisponivel
  | { disponivel: false; motivo: 'desativado' | 'amostra_insuficiente' | 'erro_ia' };

// "R$ 89" para valor inteiro, "R$ 89,90" para o resto.
export const reaisCurtos = (valor: number) =>
  valor.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: Number.isInteger(valor) ? 0 : 2,
    maximumFractionDigits: 2,
  });

export function descricaoPecasComparaveis(resposta: PecasComparaveisDisponivel): string {
  const pecas = resposta.n_pecas === 1 ? 'peça' : 'peças';
  const lojas = resposta.n_lojas === 1 ? 'loja' : 'lojas';
  return `Peças parecidas em lojas pequenas reais: ${reaisCurtos(resposta.preco.p25)} a ${reaisCurtos(resposta.preco.p75)} (${resposta.n_pecas} ${pecas} de ${resposta.n_lojas} ${lojas})`;
}

/** Só a resposta disponível e bem formada interessa; o resto vira null (nada aparece). */
export function pecasComparaveisValidas(resposta: unknown): PecasComparaveisDisponivel | null {
  if (!resposta || typeof resposta !== 'object') return null;
  const r = resposta as Partial<PecasComparaveisDisponivel>;
  const numero = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
  if (
    r.disponivel !== true ||
    !numero(r.n_pecas) ||
    !numero(r.n_lojas) ||
    !r.preco ||
    !numero(r.preco.p25) ||
    !numero(r.preco.mediana) ||
    !numero(r.preco.p75) ||
    !Array.isArray(r.pecas)
  ) {
    return null;
  }
  return {
    disponivel: true,
    n_pecas: r.n_pecas,
    n_lojas: r.n_lojas,
    preco: { p25: r.preco.p25, mediana: r.preco.mediana, p75: r.preco.p75 },
    // Só os três campos previstos, mesmo que a API mande mais.
    pecas: r.pecas
      .filter((p): p is PecaComparavel => !!p && typeof p.descricao === 'string' && numero(p.preco))
      .map(({ descricao, preco, justificativa }) => ({
        descricao,
        preco,
        justificativa: typeof justificativa === 'string' ? justificativa : '',
      })),
  };
}

export async function fetchPecasComparaveis(
  produtoId: string,
  signal?: AbortSignal,
): Promise<PecasComparaveisDisponivel | null> {
  const query = new URLSearchParams({ produto_id: produtoId });
  const response = await apiFetch(`/api/mercado/pecas-comparaveis?${query}`, { signal });
  if (!response.ok) return null;
  return pecasComparaveisValidas(await response.json());
}
