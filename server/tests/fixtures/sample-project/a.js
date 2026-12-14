import { runB } from './b';
import { runC } from './c.js';
import { format } from './utils';

export function runA() {
  return format(`${runB()}-${runC()}`);
}
