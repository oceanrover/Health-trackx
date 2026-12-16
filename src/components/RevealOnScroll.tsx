import React from 'react';

interface RevealOnScrollProps {
  children: React.ReactNode;
  delayMs?: number;
  className?: string;
}

export function RevealOnScroll({
  children,
  className = '',
}: RevealOnScrollProps) {
  return <div className={className}>{children}</div>;
}
