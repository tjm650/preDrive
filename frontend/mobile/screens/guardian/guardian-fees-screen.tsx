import { useCallback, useEffect, useState } from "react";
import { Alert, Text } from "react-native";
import type {
  Invoice,
  Payment,
  PaymentMethod,
  PaymentReceipt,
} from "@predrive/shared/types";
import { colors } from "@predrive/shared/tokens";
import { AppScreen, ScreenHeading } from "@/components/ui";
import { GuardianInvoiceList, GuardianPaymentReceiptCard } from "@/components/guardian";
import { createIdempotencyKey } from "@/src/lib/idempotency";
import { mobilePreDriveApi } from "@/src/lib/mobile-api";

type PayableMethod = Exclude<PaymentMethod, "card">;

export default function GuardianFeesScreen() {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [indicativeZigPerUsd, setIndicativeZigPerUsd] = useState(0);
  const [payment, setPayment] = useState<Payment | null>(null);
  const [receipt, setReceipt] = useState<PaymentReceipt | null>(null);
  const [receiptError, setReceiptError] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadFees = useCallback(async () => {
    setLoading(true);
    setError("");
    if (!mobilePreDriveApi) {
      setInvoices([]);
      setError("The secure school connection is not configured on this build.");
      setLoading(false);
      return;
    }

    try {
      const [invoiceResult, schoolResult] = await Promise.all([
        mobilePreDriveApi.finance.listInvoices({ page: 1, pageSize: 100 }),
        mobilePreDriveApi.school.getCurrent(),
      ]);
      if (!invoiceResult.ok) throw new Error(invoiceResult.error.message);
      if (!schoolResult.ok) throw new Error(schoolResult.error.message);
      setInvoices(invoiceResult.data.items);
      setIndicativeZigPerUsd(schoolResult.data.indicativeZigPerUsd);
    } catch (loadError) {
      setInvoices([]);
      setError(
        loadError instanceof Error
          ? loadError.message
          : "Fee records could not be loaded.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadFees();
  }, [loadFees]);

  const createPaymentRequest = useCallback(
    (invoice: Invoice, method: PayableMethod) =>
      new Promise<void>((resolve, reject) => {
        const amount = new Intl.NumberFormat("en-US", {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        }).format(invoice.balance.amount);
        const formattedAmount =
          invoice.balance.currency === "USD" ? `US$${amount}` : `ZiG ${amount}`;
        Alert.alert(
          "Create payment request?",
          `This will create a ${method.replace("_", " ")} request for ${formattedAmount}. It is not proof of settlement; only the school service can confirm a completed payment.`,
          [
            { text: "Cancel", style: "cancel", onPress: () => resolve() },
            {
              text: "Continue",
              onPress: () => {
                void (async () => {
                  if (!mobilePreDriveApi) {
                    reject(new Error("The secure school connection is unavailable."));
                    return;
                  }
                  const result = await mobilePreDriveApi.finance.initiatePayment({
                    invoiceId: invoice.id,
                    amount: invoice.balance,
                    method,
                    idempotencyKey: createIdempotencyKey(),
                  });
                  if (!result.ok) {
                    reject(new Error(result.error.message));
                    return;
                  }

                  setPayment(result.data);
                  setReceipt(null);
                  setReceiptError("");
                  if (result.data.status === "succeeded") {
                    const receiptResult = await mobilePreDriveApi.finance.getReceipt(
                      result.data.id,
                    );
                    if (receiptResult.ok) setReceipt(receiptResult.data);
                    else setReceiptError(receiptResult.error.message);
                  }
                  void loadFees();
                  resolve();
                })().catch((paymentError: unknown) => {
                  reject(
                    paymentError instanceof Error
                      ? paymentError
                      : new Error("The payment request could not be confirmed."),
                  );
                });
              },
            },
          ],
          { cancelable: false },
        );
      }),
    [loadFees],
  );

  return (
    <AppScreen>
      <ScreenHeading
        title="Fees and payments"
        subtitle="Review published invoices and request payment through your school."
      />
      <GuardianInvoiceList
        invoices={invoices}
        indicativeZigPerUsd={indicativeZigPerUsd}
        loading={loading}
        error={error || null}
        onRetry={() => void loadFees()}
        onPayInvoice={createPaymentRequest}
      />
      {payment ? (
        <GuardianPaymentReceiptCard payment={payment} receipt={receipt} />
      ) : null}
      {receiptError ? (
        <Text style={{ color: colors.danger, fontSize: 14, lineHeight: 20 }}>
          {receiptError}
        </Text>
      ) : null}
    </AppScreen>
  );
}
