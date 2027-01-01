import React, {type ComponentPropsWithoutRef} from 'react';
import {Panah} from '../icons';

export function InteractiveHoverButton({children, className = '', ...props}: ComponentPropsWithoutRef<'button'>) {
  return (
    <button
      {...props}
      className={`interactive-hover-button ${className}`}
    >
      <span className="interactive-hover-button__base">
        <span aria-hidden="true" className="interactive-hover-button__dot" />
        <span className="interactive-hover-button__label">{children}</span>
      </span>
      <span aria-hidden="true" className="interactive-hover-button__hover">
        <span>{children}</span>
        <Panah size={20} />
      </span>
    </button>
  );
}