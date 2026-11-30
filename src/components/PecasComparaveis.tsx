"use client";

import { ChevronDown } from "lucide-react";
import { useEffect, useId, useState } from "react";
import {
  descricaoPecasComparaveis,
  fetchPecasComparaveis,
  reaisCurtos,
  type PecasComparaveisDisponivel,
} from "@/src/lib/comparacaoPeca";

/**
 * Linha "Peças parecidas em lojas pequenas reais", abaixo da faixa de
 * mercado do PricingModal, com a lista expansível das peças (descrição,
 * preço e justificativa). Carrega sozinha; indisponível, desativada ou com
 * erro, não mostra nada e o modal fica como antes.
 */
export default function PecasComparaveis({
  produtoId,
  visivel = true,
}: {
  produtoId?: string | null;
  // Montado desde a abertura do modal, para carregar junto com os cenários;
  // só aparece quando o modal deixa de carregar.
  visivel?: boolean;
}) {
  const [resultado, setResultado] = useState<{ produtoId: string; dados: PecasComparaveisDisponivel } | null>(null);
  const [aberto, setAberto] = useState(false);
  const listaId = useId();

  useEffect(() => {
    if (!produtoId) return;
    const controller = new AbortController();
    fetchPecasComparaveis(produtoId, controller.signal)
      .then((dados) => {
        if (!controller.signal.aborted) setResultado(dados ? { produtoId, dados } : null);
      })
      .catch(() => {
        // Erro de rede ou abortado: nada aparece.
      });
    return () => controller.abort();
  }, [produtoId]);

  const dados = resultado && resultado.produtoId === produtoId ? resultado.dados : null;
  if (!dados || !visivel) return null;

  return (
    <div className="mm-fade mt-2 text-[12.5px] leading-relaxed text-slate-500">
      <p>
        {descricaoPecasComparaveis(dados)}{" "}
        {dados.pecas.length > 0 && (
          <button
            type="button"
            aria-expanded={aberto}
            aria-controls={listaId}
            onClick={() => setAberto((v) => !v)}
            className="mm-hover inline-flex items-center gap-0.5 rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 align-middle text-[11px] font-medium leading-4 text-slate-600 hover:border-[#c9dcf7]"
          >
            {aberto ? "ocultar peças" : "ver peças"}
            <ChevronDown
              size={12}
              strokeWidth={2}
              aria-hidden="true"
              className={aberto ? "rotate-180 transition-transform" : "transition-transform"}
            />
          </button>
        )}
      </p>
      {aberto && (
        <ul
          id={listaId}
          className="mm-fade mt-2 max-h-36 space-y-1.5 overflow-y-auto overscroll-contain rounded-xl border border-[#e9eff8] bg-[#fbfcfe] p-2.5"
        >
          {dados.pecas.map((peca, i) => (
            <li key={i} className="text-[12px] leading-snug">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-slate-700">{peca.descricao}</span>
                <span className="shrink-0 font-bold tabular-nums text-slate-700">{reaisCurtos(peca.preco)}</span>
              </div>
              {peca.justificativa && <p className="text-[11.5px] text-slate-400">{peca.justificativa}</p>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
