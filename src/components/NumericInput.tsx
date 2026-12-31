'use client';

import React, { useState, useEffect } from 'react';

interface NumericInputProps {
  value: number;
  onChange: (val: number) => void;
  min?: number;
  max?: number;
  allowDecimal?: boolean;
  placeholder?: string;
  className?: string;
  disabled?: boolean;
  title?: string;
}

/**
 * Smooth numeric input that allows clearing the field completely while typing
 * (e.g. deleting "1" to type "265") and only clamps to `min`/`max` on blur.
 */
export const NumericInput: React.FC<NumericInputProps> = ({
  value,
  onChange,
  min = 0,
  max,
  allowDecimal = false,
  placeholder,
  className = '',
  disabled = false,
  title
}) => {
  const [rawText, setRawText] = useState<string>(String(value));
  const [isFocused, setIsFocused] = useState(false);

  useEffect(() => {
    if (!isFocused) {
      setRawText(String(value));
    }
  }, [value, isFocused]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let next = e.target.value;
    if (allowDecimal) {
      next = next.replace(',', '.').replace(/[^0-9.]/g, '');
      const parts = next.split('.');
      if (parts.length > 2) {
        next = `${parts[0]}.${parts.slice(1).join('')}`;
      }
    } else {
      next = next.replace(/[^0-9]/g, '');
    }

    setRawText(next);

    if (next === '' || next === '.') {
      return;
    }

    const parsed = allowDecimal ? parseFloat(next) : parseInt(next, 10);
    if (!isNaN(parsed)) {
      const clamped = max !== undefined ? Math.min(max, parsed) : parsed;
      onChange(clamped);
    }
  };

  const handleBlur = () => {
    setIsFocused(false);
    const parsed = allowDecimal ? parseFloat(rawText) : parseInt(rawText, 10);
    if (rawText.trim() === '' || isNaN(parsed)) {
      const fallback = min;
      setRawText(String(fallback));
      onChange(fallback);
      return;
    }
    let finalVal = Math.max(min, parsed);
    if (max !== undefined) finalVal = Math.min(max, finalVal);
    setRawText(String(finalVal));
    onChange(finalVal);
  };

  return (
    <input
      type="text"
      inputMode={allowDecimal ? 'decimal' : 'numeric'}
      disabled={disabled}
      title={title}
      placeholder={placeholder}
      value={isFocused ? rawText : String(value)}
      onFocus={(e) => {
        setIsFocused(true);
        setRawText(String(value));
        e.target.select();
      }}
      onChange={handleChange}
      onBlur={handleBlur}
      className={className}
    />
  );
};
