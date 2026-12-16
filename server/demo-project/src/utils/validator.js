export function requireNonEmpty(value, fieldName) {
  if (!value || String(value).trim().length === 0) {
    throw new Error(`${fieldName} is required`);
  }
}
