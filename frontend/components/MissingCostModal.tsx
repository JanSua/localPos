"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import {
  useAcceptCurrentHistoricalCosts,
  useMissingCostItems,
  useSaveHistoricalCost,
} from "@/hooks/useInvoices";
import { useToast } from "@/components/Toast";
import { formatMoney } from "@/lib/format";
import { formatColombiaDate } from "@/lib/colombia-time";
import { ApiError } from "@/lib/api";

const PAGE_SIZE = 25;

export function MissingCostModal({
  sym,
  from,
  to,
  withoutCurrentCost = false,
  onClose,
}: {
  sym: string;
  from?: string;
  to?: string;
  withoutCurrentCost?: boolean;
  onClose: () => void;
}) {
  const [skip, setSkip] = useState(0);
  const [drafts, setDrafts] = useState<Record<number, string>>({});
  const { data, isLoading, isError, error } = useMissingCostItems(
    skip,
    true,
    from,
    to,
    withoutCurrentCost,
  );
  const saveCost = useSaveHistoricalCost();
  const acceptCurrentCosts = useAcceptCurrentHistoricalCosts();
  const { show } = useToast();

  async function save(itemId: number, value: string) {
    const purchasePrice = Number(value);
    if (!value.trim() || !Number.isFinite(purchasePrice) || purchasePrice < 0) {
      show("Ingresa un costo válido mayor o igual a cero.", "error");
      return;
    }
    try {
      await saveCost.mutateAsync({ id: itemId, purchasePrice });
      setDrafts((current) => {
        const next = { ...current };
        delete next[itemId];
        return next;
      });
      setSkip(0);
      show("Costo histórico guardado.", "success");
    } catch (err) {
      show(
        err instanceof ApiError ? err.message : "No se pudo guardar el costo.",
        "error",
      );
    }
  }

  async function acceptCurrentPrices() {
    try {
      const result = await acceptCurrentCosts.mutateAsync({ from, to });
      setSkip(0);
      show(`${result.updated} costo(s) actual(es) guardado(s) como costo histórico.`, "success");
    } catch (err) {
      show(
        err instanceof ApiError ? err.message : "No se pudieron aceptar los costos actuales.",
        "error",
      );
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onMouseDown={(event) => {
        if (
          event.target === event.currentTarget &&
          !saveCost.isPending &&
          !acceptCurrentCosts.isPending
        ) {
          onClose();
        }
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="missing-cost-title"
        className="flex max-h-[90vh] w-full max-w-5xl flex-col rounded-xl border border-border bg-surface p-5 shadow-2xl"
      >
        <div className="mb-3 flex items-start justify-between gap-4">
          <div>
            <h2 id="missing-cost-title" className="text-lg font-semibold text-foreground">
              Completar costos de ventas históricas
            </h2>
            <p className="mt-1 text-sm text-foreground-muted">
              Acepta en bloque los costos actuales de productos vinculados o
              ingresa manualmente el costo histórico de cada línea sin precio actual.
            </p>
            {data && (
              <p className="mt-1 text-xs text-foreground-muted">
                {data.total} línea(s) sin costo histórico guardado.
              </p>
            )}
          </div>
          <button
            type="button"
            aria-label="Cerrar"
            onClick={onClose}
            disabled={saveCost.isPending || acceptCurrentCosts.isPending}
            className="text-foreground/50 hover:text-foreground disabled:opacity-50"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-auto rounded-lg border border-border">
          {isLoading ? (
            <p className="p-8 text-center text-sm text-foreground-muted">Cargando…</p>
          ) : isError ? (
            <p className="p-8 text-center text-sm text-danger">
              {error instanceof ApiError ? error.message : "No se pudieron cargar los costos pendientes."}
            </p>
          ) : !data?.items.length ? (
            <p className="p-8 text-center text-sm text-foreground-muted">
              No hay más líneas pendientes de costo.
            </p>
          ) : (
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="sticky top-0 bg-surface-muted text-xs uppercase text-foreground-muted">
                <tr>
                  <th className="p-3">Factura / fecha</th>
                  <th className="p-3">Artículo</th>
                  <th className="p-3 text-right">Cant.</th>
                  <th className="p-3 text-right">Venta</th>
                  <th className="p-3">Costo unitario</th>
                  <th className="p-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {data.items.map((item) => {
                  const value = drafts[item.id] ??
                    (item.suggestedCost == null ? "" : String(item.suggestedCost));
                  return (
                    <tr key={item.id}>
                      <td className="p-3">
                        <span className="block font-medium text-brand">{item.invoice.invoiceNumber}</span>
                        <span className="text-xs text-foreground-muted">
                          {formatColombiaDate(item.invoice.createdAt)}
                        </span>
                      </td>
                      <td className="p-3 text-foreground">{item.name}</td>
                      <td className="p-3 text-right text-foreground">{item.quantity}</td>
                      <td className="p-3 text-right text-foreground">{formatMoney(item.total, sym)}</td>
                      <td className="p-3">
                        <label className="sr-only" htmlFor={`historical-cost-${item.id}`}>
                          Costo unitario histórico de {item.name}
                        </label>
                        <input
                          id={`historical-cost-${item.id}`}
                          type="number"
                          min="0"
                          step="0.01"
                          value={value}
                          onChange={(event) =>
                            setDrafts((current) => ({ ...current, [item.id]: event.target.value }))
                          }
                          className="w-32 rounded-lg border border-border bg-surface px-2 py-1.5 text-right text-foreground"
                        />
                        {item.suggestedCost != null && (
                          <span className="mt-1 block text-[11px] text-foreground-muted">
                            Precio actual de inventario: {formatMoney(item.suggestedCost, sym)}
                          </span>
                        )}
                      </td>
                      <td className="p-3 text-right">
                        <Button
                          type="button"
                          variant="secondary"
                          className="px-3 py-1.5"
                          disabled={saveCost.isPending || acceptCurrentCosts.isPending || !value.trim()}
                          onClick={() => void save(item.id, value)}
                        >
                          Guardar
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        <div className="mt-3 flex items-center justify-between">
          <span className="text-xs text-foreground-muted">
            {data?.total ? `${skip + 1}–${Math.min(skip + PAGE_SIZE, data.total)} de ${data.total}` : ""}
          </span>
          <div className="flex flex-wrap justify-end gap-2">
            {!!data?.withCurrentCost && (
              <Button
                type="button"
                variant="secondary"
                disabled={acceptCurrentCosts.isPending || saveCost.isPending}
                onClick={() => void acceptCurrentPrices()}
              >
                {acceptCurrentCosts.isPending
                  ? "Guardando…"
                  : `Aceptar costos actuales (${data.withCurrentCost})`}
              </Button>
            )}
            <Button
              variant="secondary"
              className="px-3 py-2"
              aria-label="Página anterior"
              disabled={skip === 0 || saveCost.isPending || acceptCurrentCosts.isPending}
              onClick={() => setSkip(Math.max(0, skip - PAGE_SIZE))}
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </Button>
            <Button
              variant="secondary"
              className="px-3 py-2"
              aria-label="Página siguiente"
              disabled={!data || skip + PAGE_SIZE >= data.total || saveCost.isPending || acceptCurrentCosts.isPending}
              onClick={() => setSkip(skip + PAGE_SIZE)}
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
