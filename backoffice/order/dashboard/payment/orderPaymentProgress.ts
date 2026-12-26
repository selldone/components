type Money = number | string | null | undefined;
type Phase = 'recorded' | 'credit' | 'due' | 'handover' | 'processing' | 'authorized' | 'failed' | 'canceled';

interface Payment {
  id?: number | string;
  gateway?: { code?: string; name?: string; cod?: boolean } | null;
  status?: string;
  currency?: string;
  amount?: Money;
  payment_at?: string | null;
  refund_amount?: Money;
  payment_refunds?: {
    records: { status: string; amount: Money; currency: string }[];
    incomplete: boolean;
  };
}

interface GiftCard {
  currency?: string;
  pivot?: { amount?: Money };
}

interface Bill {
  id?: number | string;
  status?: string;
  currency?: string;
  price?: Money;
  payment?: Payment | null;
  gift_cards?: GiftCard[];
}

interface Order {
  status?: string;
  currency?: string;
  price?: Money;
  tax?: Money;
  tax_shipping?: Money;
  tax_included?: boolean;
  payment?: Payment | null;
  bills?: Bill[];
  bills_count?: Money;
  gift_cards?: GiftCard[];
  wallet_transaction?: { type?: string; amount?: Money; currency?: string } | null;
  transactions_pending?: (Payment & { cod?: boolean; issued_at?: string })[];
  cod_deposit?: { amount: Money; remaining: Money; currency: string; paid: boolean } | null;
  service_deposit?: { amount: Money; remaining: Money; currency: string; paid: boolean; bill_id: number | null; settled: boolean } | null;
  cod_advance_payment?: Payment | null;
  cod_balance_payment?: Payment | null;
}

interface PaymentStage {
  label: string;
  name?: string;
  number?: number | string;
  phase: Phase;
  currency: string;
  amount: number;
  refunded?: number;
  refundPending?: number;
  refundIncomplete?: boolean;
  wallet?: boolean;
}

const key = (name: string) => `process_center.modern.progress_${name}`;
const amount = (value: Money, allowNegative = false) => {
  if (value == null || value === '') return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) && (allowNegative || parsed >= 0) ? parsed : null;
};
const moneySum = (value: number) => Number(value.toFixed(8));
const confirmed = (payment?: Payment | null) => payment?.status === 'Succeeded' && Boolean(payment.payment_at);

function paymentPhase(status?: string): Phase {
  switch (status) {
    case 'RequireCapture': return 'authorized';
    case 'Processing': return 'processing';
    case 'Failed':
    case 'Canceled': return 'failed';
    default: return 'due';
  }
}

function refundAmounts(payment: Payment | null | undefined, currency: string, captured: number) {
  let refunded = 0;
  let refundPending = 0;
  const projection = payment?.payment_refunds;
  let refundIncomplete = projection?.incomplete ?? ((amount(payment?.refund_amount) ?? 0) > 0);
  for (const refund of projection?.records ?? []) {
    const recorded = amount(refund.amount);
    if (refund.currency !== currency || recorded == null) {
      refundIncomplete = true;
      continue;
    }
    if (refund.status === 'succeeded') refunded += recorded;
    else if (['pending', 'requires_action'].includes(refund.status)) refundPending += recorded;
  }
  refunded = moneySum(refunded);
  refundPending = moneySum(refundPending);
  if (refunded > captured) return { refunded: 0, refundPending, refundIncomplete: true };
  return { refunded, refundPending, refundIncomplete };
}

export function orderPayableAmount(order: Order): number | null {
  const price = amount(order.price);
  if (price == null) return null;
  // Match the order total's signed tax adjustments.
  const itemTax = order.tax_included ? 0 : (amount(order.tax, true) ?? 0);
  const shippingTax = amount(order.tax_shipping, true) ?? 0;
  return amount(moneySum(price + itemTax + shippingTax));
}

export function orderPaymentProgress(
  order: Order,
  mode: 'order' | 'service' | 'subscription' | 'quote' | 'fulfillment',
  cashRecorded: boolean,
) {
  const currency = order.currency || '';
  const payable = currency ? orderPayableAmount(order) : null;
  const stages: PaymentStage[] = [];
  const canceled = order.status === 'Canceled';
  const billHistory = order.bills ?? [];
  const deposit = mode === 'service' ? order.service_deposit : null;
  const newestBill = mode === 'subscription'
    ? billHistory.reduce<Bill | null>((latest, bill) => !latest || Number(bill.id) > Number(latest.id) ? bill : latest, null)
    : null;
  const billed = mode === 'service' || newestBill !== null || billHistory.length > 0;
  const bills = newestBill ? [newestBill] : billHistory;
  const partialBills = billed && mode !== 'subscription' &&
    (order.bills_count == null || amount(order.bills_count) !== billHistory.length);
  let total = billed ? (partialBills ? null : 0) : payable;
  let notice: string | null = null;
  let unavailable = !currency;
  let mixed = false;

  const addPayment = (transaction: Payment | null | undefined, label: string, planned: number, unit: string, phase: Phase, number?: Bill['id']) => {
    if (!unit) {
      unavailable = true;
      return;
    }
    stages.push({
      label,
      name: number == null && label === key('online') ? transaction?.gateway?.name : undefined,
      number,
      amount: planned,
      currency: unit,
      phase,
      ...(phase === 'recorded' && refundAmounts(transaction, unit, planned)),
    });
  };

  const addCredits = (cards: GiftCard[] | undefined, expectedCurrency: string) => {
    let applied = 0;
    for (const card of cards ?? []) {
      const value = amount(card.pivot?.amount);
      if (!value) continue;
      const unit = card.currency || expectedCurrency;
      if (!unit) {
        unavailable = true;
        continue;
      }
      stages.push({ label: key('gift_card'), phase: 'credit', amount: value, currency: unit });
      if (unit === expectedCurrency) applied += value;
      else if (expectedCurrency) mixed = true;
    }
    return moneySum(applied);
  };

  const addOutstanding = (attempt: Payment | null | undefined, label: string, value: number, unit: string, phase: Phase, number?: Bill['id']) => {
    if (phase !== 'authorized' && phase !== 'processing') {
      addPayment(attempt, label, value, unit, phase, number);
      return;
    }

    // A provider can authorize only part of the checkout amount.
    const attempted = amount(attempt?.amount);
    if (!attempted || !attempt?.currency) {
      unavailable = true;
      addPayment(attempt, label, value, unit, 'due', number);
      return;
    }
    addPayment(attempt, label, attempted, attempt.currency, phase, number);
    if (attempt.currency === unit && attempted < value) {
      addPayment(null, label, moneySum(value - attempted), unit, 'due', number);
    }
  };

  if (mode === 'fulfillment' || mode === 'quote' || order.status === 'Open') {
    total = mode === 'fulfillment' ? payable : null;
    notice = key(mode === 'fulfillment' ? 'wholesale_unavailable' : 'awaiting_invoice');
  } else if (order.cod_deposit) {
    const deposit = order.cod_deposit;
    const advance = amount(deposit.amount);
    const balance = amount(deposit.remaining);
    if (advance != null && balance != null && deposit.currency) {
      // The split is frozen at checkout after application of the customer's wallet.
      total = moneySum(advance + balance);
      addPayment(order.cod_advance_payment, 'global.payment_form.cod_advance.advance', advance, deposit.currency,
        deposit.paid ? 'recorded' : canceled ? 'canceled' : paymentPhase(order.cod_advance_payment?.status));
      addPayment(order.cod_balance_payment, 'global.commons.cod', balance, deposit.currency,
        cashRecorded ? 'recorded' : canceled ? 'canceled' : 'handover');
      notice = `process_center.modern.cod_progress_${canceled ? 'canceled' : !deposit.paid ? 'advance' : !cashRecorded ? 'balance' : 'complete'}_help`;
    } else {
      total = null;
      unavailable = true;
    }
  } else if (billed) {
    // A service may have a separate checkout prepayment. A subscription's latest bill owns its own receipt.
    const base = order.payment;
    const baseIsBill = Boolean(base && (
      bills.some(bill => bill.payment === base || (base.id != null && base.id === bill.payment?.id &&
        base.gateway?.code != null && base.gateway.code === bill.payment?.gateway?.code)) ||
      mode === 'subscription'
    ));
    if (deposit) {
      // The balance belongs to the order even before confirmation creates its bill.
      const advance = amount(deposit.amount);
      const balance = amount(deposit.remaining);
      const bill = bills.find(row => deposit.bill_id != null && Number(row.id) === deposit.bill_id);
      if (advance != null && balance != null && deposit.currency) {
        if (total != null) total += advance + balance;
        addPayment(base, 'order_service.deposit.advance', advance, deposit.currency,
          deposit.paid ? 'recorded' : canceled ? 'canceled' : paymentPhase(base?.status));
        addPayment(bill?.payment, 'order_service.deposit.balance', balance, deposit.currency,
          deposit.settled ? 'recorded' : canceled ? 'canceled' : paymentPhase(bill?.payment?.status));
      } else {
        unavailable = true;
        total = null;
      }
    } else if (confirmed(base) && !baseIsBill) {
      const value = amount(base?.amount);
      if (value != null) {
        addPayment(base, key('online'), value, base?.currency || currency, 'recorded');
        if (total != null) total += value;
      }
    }
    for (const bill of bills) {
      if (deposit?.bill_id != null && Number(bill.id) === deposit.bill_id) continue;
      const unit = bill.currency;
      const value = amount(bill.price);
      const transaction = bill.payment;
      if (value == null || !unit) {
        unavailable = true;
        continue;
      }
      if (bill.status !== 'CANCELED') {
        if (currency && unit !== currency) mixed = true;
        if (total != null) total += value;
      }
      const paid = confirmed(transaction);
      if (paid) {
        const recorded = amount(transaction?.amount);
        if (recorded != null) addPayment(transaction, key('bill'), recorded, transaction?.currency || unit, 'recorded', bill.id);
        else unavailable = true;
      }
      const credit = bill.status === 'PAYED' ? addCredits(bill.gift_cards, unit) : 0;
      if (bill.status !== 'CANCELED' && bill.status !== 'PAYED' && !paid && !canceled) {
        addOutstanding(transaction, key('bill'), value, unit, paymentPhase(transaction?.status), bill.id);
      } else if (bill.status === 'CANCELED' || (canceled && bill.status !== 'PAYED' && !paid)) {
        if (!paid) addPayment(null, key('bill'), value, unit, 'canceled', bill.id);
      } else if (bill.status === 'PAYED' && moneySum(credit + (paid ? amount(transaction?.amount) ?? 0 : 0)) !== value) {
        unavailable = true;
      }
    }
    if (partialBills) notice = key('partial_bills');
    else if (!bills.length && !stages.length) {
      total = null;
      notice = key('awaiting_invoice');
    }
  } else {
    const transaction = order.payment;
    const paid = confirmed(transaction);
    const wallet = order.wallet_transaction;
    const walletValue = !canceled && wallet?.type === 'subtract' ? amount(wallet.amount) : null;
    if (walletValue && wallet?.currency) {
      const unit = wallet.currency;
      stages.push({ label: key('wallet'), phase: 'credit', amount: walletValue, currency: unit, wallet: true });
      if (total != null && unit === currency) total = moneySum(total + walletValue);
    }
    if (walletValue && !wallet?.currency) unavailable = true;
    const credit = order.status === 'Payed' && (!transaction || paid) ? addCredits(order.gift_cards, currency) : 0;
    const nativeCurrency = transaction?.currency || currency;
    const cash = cashRecorded || order.status === 'COD' || transaction?.gateway?.cod ||
      order.transactions_pending?.some(attempt => attempt.cod);
    const label = cash ? 'global.commons.cod' : key('online');
    if (paid) {
      const value = amount(transaction?.amount);
      if (value != null) addPayment(transaction, label, value, nativeCurrency, 'recorded');
      else unavailable = true;
    }
    const remaining = payable == null ? null : moneySum(payable - credit -
      (paid && nativeCurrency === currency ? amount(transaction?.amount) ?? 0 : 0));
    if (remaining != null && remaining > 0 && !paid && !canceled) {
      const attempt = [...(order.transactions_pending ?? [])]
        .sort((a, b) => String(b.issued_at ?? '').localeCompare(String(a.issued_at ?? '')))[0];
      const activeStatus = transaction?.status ?? attempt?.status;
      // Orders may already be marked Payed while the card authorization still needs capture.
      if (order.status === 'Payed' && !activeStatus) unavailable = true;
      else addOutstanding(transaction ?? attempt, label, remaining, currency, cash ? 'handover' : paymentPhase(activeStatus));
    }
  }

  const active = stages.filter(stage => stage.phase !== 'canceled');
  mixed = mixed || (currency
    ? active.some(stage => stage.currency !== currency)
    : new Set(active.map(stage => stage.currency)).size > 1);
  const recorded = active.filter(stage => stage.phase === 'recorded' || stage.phase === 'credit');
  const sum = (pick: (stage: PaymentStage) => number) => moneySum(recorded.reduce((value, stage) =>
    value + (stage.currency === currency ? pick(stage) : 0), 0));
  const received = sum(stage => stage.amount);
  const ledgerReceived = sum(stage => stage.wallet ? 0 : stage.amount);
  const refunded = sum(stage => stage.refunded ?? 0);
  const pendingRefund = sum(stage => stage.refundPending ?? 0);
  const refundIncomplete = recorded.some(stage => stage.refundIncomplete);
  const measured = moneySum(active.reduce((value, stage) => value + stage.amount, 0));
  const basis = canceled ? received : total;
  const comparable = !unavailable && !mixed && !refundIncomplete && basis != null;
  const remaining = basis == null ? null : moneySum(basis - measured);
  // A known gap after all recorded contributions is a comparison, not a balance to collect.
  const difference = !canceled && comparable && recorded.length > 0 && active.length === recorded.length
    && remaining !== null && remaining !== 0 ? Math.abs(remaining) : null;
  const residual = difference !== null ? Math.max(remaining ?? 0, 0) : 0;
  const showTrack = comparable && basis > 0 && (remaining === 0 || residual > 0);
  const segments = showTrack ? active.flatMap(stage => {
    const reversal = stage.refunded ?? 0;
    return [
      { phase: stage.phase, amount: moneySum(stage.amount - reversal), stage },
      { phase: 'refund' as const, amount: reversal, stage },
    ].filter(segment => segment.amount > 0);
  }) : [];

  return {
    currency,
    total: !currency || total == null || mixed && billed ? null : moneySum(total),
    payable,
    received,
    ledgerReceived: mixed || partialBills || unavailable || mode === 'fulfillment' || mode === 'quote' || order.status === 'Open'
      ? null : ledgerReceived,
    refunded,
    net: refundIncomplete ? null : moneySum(received - refunded),
    pendingRefund,
    refundIncomplete,
    hasCredit: recorded.some(stage => stage.phase === 'credit'),
    mixed,
    partialBills,
    unavailable,
    notice,
    stages,
    recorded,
    basis: showTrack ? basis : null,
    segments: showTrack && residual > 0 ? [...segments, { phase: 'difference' as const, amount: residual, stage: null }] : segments,
    difference,
    scope: mode === 'subscription' ? key('latest_bill') : billed && !deposit ? key('issued_charges') : key('order_total'),
  };
}
