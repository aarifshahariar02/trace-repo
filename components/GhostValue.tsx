import React from 'react';

interface GhostValueProps {
  value: string | number;
  isGhostMode: boolean;
  className?: string;
  prefix?: string;
}

export const GhostValue: React.FC<GhostValueProps> = ({ value, isGhostMode, className = "", prefix = "" }) => {
  const displayValue = typeof value === 'number' 
    ? value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) 
    : value;

  if (isGhostMode) {
    return (
      <span className={`filter blur-sm select-none transition-all duration-300 ${className}`}>
        {prefix}9,999.99
      </span>
    );
  }

  return (
    <span className={`transition-all duration-300 ${className}`}>
      {prefix}{displayValue}
    </span>
  );
};