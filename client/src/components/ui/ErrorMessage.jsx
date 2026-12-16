import Button from './Button';

function ErrorMessage({ message, onRetry, retryLabel = 'Retry', className = '' }) {
  if (!message) {
    return null;
  }

  return (
    <div className={`error-message ${className}`.trim()} role="alert">
      <p className="error-message-text">{message}</p>
      {onRetry && (
        <Button variant="secondary" onClick={onRetry}>
          {retryLabel}
        </Button>
      )}
    </div>
  );
}

export default ErrorMessage;
