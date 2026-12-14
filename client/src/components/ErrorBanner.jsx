function ErrorBanner({ message }) {
  if (!message) {
    return null;
  }

  return (
    <div className="status-banner status-error" role="alert">
      {message}
    </div>
  );
}

export default ErrorBanner;
