import { recordInvoice } from './billingService.js';

export function chargePayment(userId, amount) {
  const invoice = recordInvoice(userId, amount);
  return { paid: true, invoiceId: invoice.id };
}

export function getPaymentStatus(invoiceId) {
  return { invoiceId, status: 'settled' };
}
