import { useCallback, useEffect, useState } from "react";
import Head from "next/head";
import { createPageRequest } from "@predrive/shared/api";
import type { Invoice } from "@predrive/shared/types";
import { AdminShell } from "../../components/admin/AdminShell";
import { PageHeader } from "../../components/admin/PageHeader";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { getWebApi } from "../../lib/api";

function formatMoney(amount: number, currency: Invoice["balance"]["currency"]): string {
  const formatted = new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
  return currency === "USD" ? `US$${formatted}` : `ZiG ${formatted}`;
}

export default function AdminFinance() {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadInvoices = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await getWebApi().finance.listInvoices(createPageRequest(1, 100));
      if (!result.ok) throw new Error(result.error.message);
      setInvoices(result.data.items);
    } catch (loadError) {
      setInvoices([]);
      setError(
        loadError instanceof Error
          ? loadError.message
          : "Finance records could not be loaded.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadInvoices();
  }, [loadInvoices]);

  const outstandingInvoices = invoices.filter(
    (invoice) => !["paid", "void", "draft"].includes(invoice.status),
  );
  const outstandingByCurrency = outstandingInvoices.reduce(
    (totals, invoice) => {
      totals[invoice.balance.currency] += invoice.balance.amount;
      return totals;
    },
    { USD: 0, ZiG: 0 },
  );
  const outstandingLabel = (["USD", "ZiG"] as const)
    .filter((currency) =>
      outstandingInvoices.some((invoice) => invoice.balance.currency === currency),
    )
    .map((currency) => formatMoney(outstandingByCurrency[currency], currency))
    .join(" · ");

  return (
    <>
      <Head>
        <title>Fees and payments | preDrive</title>
        <meta name="robots" content="noindex,nofollow" />
      </Head>
      <AdminShell>
        <PageHeader
          title="Fees and payments"
          description="Review school invoice balances and payment status."
        />
        <div className="grid gap-6">
          <div className="grid gap-4 sm:grid-cols-3">
            <Card className="p-5">
              <p className="text-sm font-medium text-ink/65">Invoices loaded</p>
              <p className="mt-2 font-display text-3xl font-bold">{invoices.length}</p>
            </Card>
            <Card className="p-5">
              <p className="text-sm font-medium text-ink/65">Overdue invoices</p>
              <p className="mt-2 font-display text-3xl font-bold">
                {invoices.filter((invoice) => invoice.status === "overdue").length}
              </p>
            </Card>
            <Card className="p-5">
              <p className="text-sm font-medium text-ink/65">Outstanding balance</p>
              <p className="mt-2 font-display text-2xl font-bold">
                {outstandingLabel || "—"}
              </p>
              {outstandingInvoices.some(
                (invoice) => invoice.balance.currency === "USD",
              ) &&
              outstandingInvoices.some(
                (invoice) => invoice.balance.currency === "ZiG",
              ) ? (
                <p className="mt-1 text-xs text-ink/60">
                  Loaded balances in different currencies are not combined.
                </p>
              ) : null}
            </Card>
          </div>

          {loading ? (
            <Card className="p-10 text-center text-sm text-ink/65" aria-live="polite">
              Loading finance records…
            </Card>
          ) : error ? (
            <Card className="border-danger/30 p-6" role="alert">
              <h2 className="font-bold">Finance data unavailable</h2>
              <p className="mt-2 text-sm text-ink/70">{error}</p>
              <Button
                className="mt-4"
                variant="outline"
                onClick={() => void loadInvoices()}
              >
                Try again
              </Button>
            </Card>
          ) : invoices.length === 0 ? (
            <Card className="p-10 text-center">
              <h2 className="font-bold">No invoices found</h2>
              <p className="mt-2 text-sm text-ink/65">
                Published school invoices will appear here when available.
              </p>
            </Card>
          ) : (
            <Card className="p-5">
              <h2 className="text-lg font-bold">Invoice register</h2>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[700px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-line text-xs uppercase tracking-wide text-ink/60">
                      <th className="px-3 py-3">Invoice</th>
                      <th className="px-3 py-3">Child reference</th>
                      <th className="px-3 py-3">Due date</th>
                      <th className="px-3 py-3">Total</th>
                      <th className="px-3 py-3">Balance</th>
                      <th className="px-3 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {invoices.map((invoice) => (
                      <tr
                        key={invoice.id}
                        className="border-b border-line last:border-0"
                      >
                        <td className="px-3 py-4 font-semibold">
                          {invoice.invoiceNumber}
                        </td>
                        <td className="px-3 py-4">{invoice.childId}</td>
                        <td className="px-3 py-4">{invoice.dueDate}</td>
                        <td className="px-3 py-4">
                          {formatMoney(invoice.total.amount, invoice.total.currency)}
                        </td>
                        <td className="px-3 py-4">
                          {formatMoney(
                            invoice.balance.amount,
                            invoice.balance.currency,
                          )}
                        </td>
                        <td className="px-3 py-4 capitalize">
                          {invoice.status.replace("_", " ")}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="mt-4 text-xs leading-5 text-ink/60">
                Payment initiation and receipt access remain in the guardian account.
                This admin page does not initiate charges.
              </p>
            </Card>
          )}
        </div>
      </AdminShell>
    </>
  );
}
