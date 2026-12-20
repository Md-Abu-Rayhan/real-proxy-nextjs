"use client";

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, Search, Check, CheckCircle2, AlertCircle } from 'lucide-react';
import {
  WORLD_COUNTRIES,
  WorldCountry,
  findCountryByDialPrefix,
} from '@/lib/countries';

interface CountryPhoneInputProps {
  value: string;
  country: WorldCountry;
  onChange: (value: string) => void;
  onCountryChange: (country: WorldCountry) => void;
  countries?: WorldCountry[];
  placeholder?: string;
  error?: string | null;
  isValid?: boolean;
  required?: boolean;
  darkMode?: boolean;
}

function CountryFlag({ code, size = 20, eager = false }: { code: string; size?: number; eager?: boolean }) {
  const [imgFailed, setImgFailed] = useState(false);
  const lower = code.toLowerCase();

  useEffect(() => {
    setImgFailed(false);
  }, [lower]);

  if (imgFailed) {
    return (
      <span
        style={{
          fontSize: '10px',
          fontWeight: 700,
          color: '#475569',
          backgroundColor: '#E2E8F0',
          padding: '2px 5px',
          borderRadius: '4px',
          lineHeight: 1.2,
          flexShrink: 0,
        }}
      >
        {code}
      </span>
    );
  }

  return (
    <img
      key={lower}
      src={`https://flagcdn.com/w40/${lower}.png`}
      alt={code}
      width={size}
      height={Math.round(size * 0.72)}
      loading={eager ? 'eager' : 'lazy'}
      onError={() => setImgFailed(true)}
      style={{
        width: `${size}px`,
        height: `${Math.round(size * 0.72)}px`,
        objectFit: 'cover',
        borderRadius: '2px',
        boxShadow: '0 0 0 1px rgba(15, 23, 42, 0.08)',
        flexShrink: 0,
        display: 'block',
      }}
    />
  );
}

export default function CountryPhoneInput({
  value,
  country,
  onChange,
  onCountryChange,
  countries = WORLD_COUNTRIES,
  placeholder,
  error,
  isValid = false,
  required = false,
  darkMode = false,
}: CountryPhoneInputProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [focused, setFocused] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  useEffect(() => {
    if (open) {
      setTimeout(() => searchInputRef.current?.focus(), 0);
    } else {
      setQuery('');
    }
  }, [open]);

  const filteredCountries = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return countries;
    const normalizedQ = q.startsWith('+') ? q : `+${q}`;
    return countries.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.code.toLowerCase().includes(q) ||
        c.dialCode.toLowerCase().includes(q) ||
        c.dialCode.toLowerCase().includes(normalizedQ)
    );
  }, [countries, query]);

  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let next = e.target.value;
    const trimmed = next.trim();
    if (trimmed.startsWith('+')) {
      const detected = findCountryByDialPrefix(trimmed);
      if (detected) {
        if (detected.dialCode !== country.dialCode) {
          onCountryChange(detected);
        }
        const afterDial = trimmed.slice(detected.dialCode.length).replace(/^[\s\-().]+/, '');
        if (afterDial.length > 0) {
          next = afterDial;
        }
      }
    } else {
      const digitsOnly = trimmed.replace(/[\s\-().]/g, '');
      const dialDigits = country.dialCode.replace('+', '');
      if (
        dialDigits.length >= 2 &&
        digitsOnly.startsWith(dialDigits) &&
        digitsOnly.length >= dialDigits.length + 8
      ) {
        next = digitsOnly.slice(dialDigits.length);
      }
    }
    onChange(next);
  };

  const resolvedPlaceholder =
    placeholder ?? (country.code === 'BD' ? '1712345678' : 'Phone number');

  const surfaceBg = darkMode ? '#1F2937' : '#F8FAFC';
  const dropdownBg = darkMode ? '#111827' : '#FFFFFF';
  const primaryText = darkMode ? '#F1F5F9' : '#163561';
  const subtleBorder = darkMode ? '#374151' : '#E2E8F0';
  const dividerColor = darkMode ? '#374151' : '#E2E8F0';

  const borderColor = error
    ? '#EF4444'
    : focused || open
      ? '#0086FF'
      : isValid
        ? '#10B981'
        : subtleBorder;

  const focusShadow = error
    ? '0 0 0 3px rgba(239, 68, 68, 0.12)'
    : focused || open
      ? '0 0 0 3px rgba(0, 134, 255, 0.1)'
      : 'none';

  return (
    <div ref={containerRef} style={{ position: 'relative', width: '100%', minWidth: 0 }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'stretch',
          width: '100%',
          borderRadius: '10px',
          border: `1px solid ${borderColor}`,
          backgroundColor: surfaceBg,
          transition: 'border-color 0.2s ease, box-shadow 0.2s ease',
          boxShadow: focusShadow,
        }}
      >
        <button
          type="button"
          className="cpi-trigger"
          onClick={() => setOpen((prev) => !prev)}
          aria-label="Select country code"
          aria-expanded={open}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            padding: '0 12px',
            backgroundColor: 'transparent',
            border: 'none',
            color: primaryText,
            fontSize: '14px',
            fontWeight: 500,
            cursor: 'pointer',
            whiteSpace: 'nowrap',
            flexShrink: 0,
          }}
        >
          <CountryFlag code={country.code} size={20} eager />
          <span style={{ fontWeight: 600, color: primaryText }}>{country.dialCode}</span>
          <ChevronDown
            size={15}
            color="#64748B"
            style={{
              transform: open ? 'rotate(180deg)' : 'rotate(0deg)',
              transition: 'transform 0.15s ease',
            }}
          />
        </button>

        <span
          aria-hidden="true"
          style={{
            width: '1px',
            alignSelf: 'stretch',
            margin: '8px 0',
            backgroundColor: dividerColor,
            flexShrink: 0,
          }}
        />

        <input
          type="tel"
          name="phoneNumber"
          className="cpi-input"
          value={value}
          onChange={handlePhoneChange}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          placeholder={resolvedPlaceholder}
          autoComplete="tel-national"
          required={required}
          style={{
            flex: 1,
            minWidth: 0,
            padding: '12px 14px',
            border: 'none',
            outline: 'none',
            backgroundColor: 'transparent',
            fontSize: '15px',
            color: primaryText,
            borderTopRightRadius: '10px',
            borderBottomRightRadius: '10px',
          }}
        />
        {(isValid || error) && (
          <span
            aria-hidden="true"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              paddingRight: '12px',
              flexShrink: 0,
            }}
          >
            {error ? (
              <AlertCircle size={16} color="#EF4444" />
            ) : (
              <CheckCircle2 size={16} color="#10B981" />
            )}
          </span>
        )}
      </div>
      {error && (
        <p style={{ marginTop: '6px', fontSize: '12px', color: '#EF4444', lineHeight: 1.4 }}>
          {error}
        </p>
      )}

      {open && (
        <div
          style={{
            position: 'absolute',
            top: 'calc(100% + 6px)',
            left: 0,
            right: 0,
            zIndex: 50,
            backgroundColor: dropdownBg,
            border: `1px solid ${subtleBorder}`,
            borderRadius: '12px',
            boxShadow: '0 16px 36px rgba(15, 23, 42, 0.14)',
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '10px 12px',
              borderBottom: `1px solid ${subtleBorder}`,
              backgroundColor: surfaceBg,
            }}
          >
            <Search size={16} color="#94A3B8" style={{ flexShrink: 0 }} />
            <input
              ref={searchInputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search country name, code (BD, US), or +880..."
              style={{
                width: '100%',
                border: 'none',
                outline: 'none',
                backgroundColor: 'transparent',
                fontSize: '14px',
                color: primaryText,
              }}
            />
          </div>

          <div style={{ maxHeight: '260px', overflowY: 'auto', WebkitOverflowScrolling: 'touch' }}>
            {filteredCountries.length === 0 ? (
              <div
                style={{
                  padding: '16px',
                  textAlign: 'center',
                  fontSize: '13px',
                  color: '#94A3B8',
                }}
              >
                No matching country found.
              </div>
            ) : (
              filteredCountries.map((c) => {
                const isSelected = c.code === country.code;
                return (
                  <button
                    key={c.code}
                    type="button"
                    onClick={() => {
                      onCountryChange(c);
                      setOpen(false);
                    }}
                    style={{
                      width: '100%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '10px',
                      padding: '9px 14px',
                      border: 'none',
                      backgroundColor: isSelected
                        ? (darkMode ? '#1E3A5F' : '#EFF6FF')
                        : dropdownBg,
                      color: primaryText,
                      fontSize: '14px',
                      textAlign: 'left',
                      cursor: 'pointer',
                    }}
                  >
                    <span
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '10px',
                        minWidth: 0,
                      }}
                    >
                      <CountryFlag code={c.code} size={20} />
                      <span
                        style={{
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                          fontWeight: isSelected ? 600 : 400,
                        }}
                      >
                        {c.name}
                      </span>
                    </span>

                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        color: isSelected ? '#0086FF' : '#475569',
                        fontWeight: 600,
                        fontSize: '13px',
                        flexShrink: 0,
                      }}
                    >
                      {c.dialCode}
                      {isSelected && <Check size={14} color="#0086FF" />}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}

      <style jsx>{`
        @media (max-width: 480px) {
          .cpi-trigger {
            padding: 0 9px !important;
            gap: 5px !important;
            font-size: 13px !important;
          }
          .cpi-input {
            padding: 12px 10px !important;
            font-size: 16px !important;
          }
        }
      `}</style>
    </div>
  );
}
