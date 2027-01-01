import type { ComponentProps } from 'react'
import './Button.css'

type Props = ComponentProps<'button'> & { variant?: 'quiet' | 'outline' | 'solid' | 'text' }

export default function Button({ variant = 'quiet', className = '', type = 'button', ...props }: Props) {
  return <button type={type} className={`button button--${variant} ${className}`} {...props} />
}
