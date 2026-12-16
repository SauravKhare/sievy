'use client'

import { useState } from 'react'

import { SelectField } from '@/components/app/select-field'
import { Input } from '@/components/ui/input'
import { CURRENCIES, currencySymbol, formatNumberInput } from '@/lib/currency'
import { cn } from '@/lib/utils'

/** A currency-aware number input: groups digits, shows the currency symbol. */
export function CurrencyInput({
  value,
  onChange,
  currency,
  placeholder,
  className,
  id,
  'aria-label': ariaLabel,
  'aria-describedby': ariaDescribedBy,
}: {
  value: string
  onChange: (value: string) => void
  currency: string
  placeholder?: string
  className?: string
  id?: string
  'aria-label'?: string
  'aria-describedby'?: string
}) {
  const [focused, setFocused] = useState(false)
  const display = focused ? value : formatNumberInput(value)

  return (
    <div className={cn('relative', className)}>
      <span
        aria-hidden
        className="text-muted-foreground pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-xs tabular-nums"
      >
        {currencySymbol(currency)}
      </span>
      <Input
        id={id}
        aria-label={ariaLabel}
        aria-describedby={ariaDescribedBy}
        inputMode="numeric"
        value={display}
        placeholder={placeholder}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onChange={(event) => onChange(event.target.value.replace(/[^\d]/g, ''))}
        className="pl-7 tabular-nums"
      />
    </div>
  )
}

/** A selector for the money currency, shared across money fields. */
export function CurrencySelect({
  value,
  onChange,
  className,
  id,
  'aria-label': ariaLabel,
  'aria-describedby': ariaDescribedBy,
}: {
  value: string
  onChange: (value: string) => void
  className?: string
  id?: string
  'aria-label'?: string
  'aria-describedby'?: string
}) {
  return (
    <SelectField
      id={id}
      aria-label={ariaLabel}
      aria-describedby={ariaDescribedBy}
      className={className}
      value={value}
      onChange={onChange}
      options={CURRENCIES.map((currency) => ({
        value: currency.code,
        label: `${currency.code} — ${currency.label}`,
      }))}
    />
  )
}
