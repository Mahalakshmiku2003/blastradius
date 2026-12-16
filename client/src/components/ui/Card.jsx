import { createElement } from 'react';

function Card({ as = 'section', className = '', children, ...rest }) {
  const classes = ['card', className].filter(Boolean).join(' ');

  return createElement(as, { className: classes, ...rest }, children);
}

export default Card;
