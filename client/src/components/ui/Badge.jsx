function Badge({ variant = 'neutral', className = '', children }) {
  const classes = ['badge', `badge-${variant}`, className].filter(Boolean).join(' ');

  return <span className={classes}>{children}</span>;
}

export default Badge;
