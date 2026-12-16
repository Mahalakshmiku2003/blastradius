import { chargePayment } from './paymentService.js';
import { requireNonEmpty } from '../utils/validator.js';

export function createOrder(userId, amount) {
  requireNonEmpty(userId, 'userId');
  const receipt = chargePayment(userId, amount);
  return { id: 'ord_1', userId, amount, receipt };
}
