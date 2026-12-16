import Button from './Button';

export function sanitizeErrorText(raw) {
  if (typeof raw !== 'string') {
    return 'Something went wrong. Please try again.';
  }
  const trimmed = raw.trim();
  if (!trimmed) {
    return '';
  }
  if (trimmed === 'Network Error') {
    return 'Unable to reach the server. Please check your connection and try again.';
  }
  if (/^Request failed with status code \d+/i.test(trimmed)) {
    return 'The server could not complete that request. Please try again.';
  }
  // Never expose multi-line stack traces or raw JSON payloads in UI banners.
  if (trimmed.startsWith('{') || trimmed.startsWith('[') || /\bat\s+\S+\s+\(/.test(trimmed)) {
    return 'An unexpected server error occurred. Please try again.';
  }
  return trimmed.split('\n')[0];
}

function ErrorMessage({ message, onRetry, retryLabel = 'Retry', className = '' }) {
  const friendly = sanitizeErrorText(message);
  if (!friendly) {
    return null;
  }

  return (
    <div className={`error-message ${className}`.trim()} role="alert">
      <p className="error-message-text">{friendly}</p>
      {onRetry && (
        <Button variant="secondary" onClick={onRetry}>
          {retryLabel}
        </Button>
      )}
    </div>
  );
}

export default ErrorMessage;
