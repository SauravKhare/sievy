'use client'

import * as React from 'react'

import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'

type ControlProps = {
  id?: string
  'aria-describedby'?: string
  'aria-invalid'?: boolean
}

/**
 * A labelled form row. Generates an id and wires `htmlFor`/`aria-describedby`
 * to a single control child so labels and messages are always associated.
 */
export function Field({
  label,
  hint,
  error,
  required,
  htmlFor,
  children,
  className,
}: {
  label?: string
  hint?: string
  error?: string
  required?: boolean
  htmlFor?: string
  children: React.ReactNode
  className?: string
}) {
  const generatedId = React.useId()
  const controlId = htmlFor ?? generatedId
  const messageId = error
    ? `${controlId}-error`
    : hint
      ? `${controlId}-hint`
      : undefined

  const control = React.isValidElement(children)
    ? React.cloneElement(children as React.ReactElement<ControlProps>, {
        id: (children.props as ControlProps).id ?? controlId,
        'aria-describedby':
          (children.props as ControlProps)['aria-describedby'] ?? messageId,
        'aria-invalid': error
          ? true
          : (children.props as ControlProps)['aria-invalid'],
      })
    : children

  return (
    <div className={cn('grid gap-2', className)}>
      {label ? (
        <Label htmlFor={controlId} className="text-foreground/85 text-xs">
          {label}
          {required ? (
            <span className="text-muted-foreground" aria-hidden>
              {' '}
              *
            </span>
          ) : null}
        </Label>
      ) : null}
      {control}
      {error ? (
        <p id={messageId} className="text-destructive text-xs">
          {error}
        </p>
      ) : hint ? (
        <p id={messageId} className="text-muted-foreground text-xs">
          {hint}
        </p>
      ) : null}
    </div>
  )
}

/** A responsive two-column grid for related fields. */
export function FieldGrid({
  children,
  className,
}: {
  children: React.ReactNode
  className?: string
}) {
  return (
    <div className={cn('grid gap-x-5 gap-y-4 sm:grid-cols-2', className)}>
      {children}
    </div>
  )
}
