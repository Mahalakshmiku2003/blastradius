import { logInfo } from '../utils/index.js';
import { requireNonEmpty } from '../utils/validator.js';

export function findUserById(userId) {
  requireNonEmpty(userId, 'userId');
  logInfo(`Fetching user ${userId}`);
  return { id: userId, name: 'Demo User' };
}
