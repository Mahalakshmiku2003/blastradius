import { getPaymentStatus } from './paymentService.js';
import { logInfo } from '../utils/logger.js';

export function recordInvoice(userId, amount) {
  const id = `inv_${userId}`;
  const status = getPaymentStatus(id);
  logInfo(`Recorded invoice ${id} for ${amount} (${status.status})`);
  return { id, userId, amount };
}
