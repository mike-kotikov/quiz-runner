import type { ButtonHTMLAttributes, ReactNode } from 'react'
import './Button.css'

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  children: ReactNode
  tone?: 'accent' | 'ghost'
}

export function Button({
  children,
  tone = 'accent',
  className = '',
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`ui-button ui-button-${tone} ${className}`.trim()}
      {...props}
    >
      {children}
    </button>
  )
}
