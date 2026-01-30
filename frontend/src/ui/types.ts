/**
 * UI Component Abstraction Layer
 * 
 * Defines interfaces for UI components.
 * Allows switching between UI libraries (Syncfusion, Material-UI, etc.)
 * without changing consuming code.
 */

import { ReactNode, FormEvent } from 'react'

// Input/TextBox Component
export interface InputProps {
  id?: string
  name?: string
  value: string
  onChange: (value: string) => void
  placeholder?: string
  type?: 'text' | 'email' | 'password' | 'number' | 'url'
  disabled?: boolean
  required?: boolean
  label?: string
  error?: string
  className?: string
}

// Button Component
export interface ButtonProps {
  children: ReactNode
  onClick?: () => void
  type?: 'button' | 'submit' | 'reset'
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost'
  disabled?: boolean
  loading?: boolean
  className?: string
}

// Select/Dropdown Component
export interface SelectOption {
  value: string
  label: string
}

export interface SelectProps {
  id?: string
  name?: string
  value: string
  onChange: (value: string) => void
  options: SelectOption[]
  placeholder?: string
  disabled?: boolean
  required?: boolean
  label?: string
  error?: string
  className?: string
}

// Form Component
export interface FormProps {
  children: ReactNode
  onSubmit: (e: FormEvent) => void
  className?: string
}

// Textarea Component
export interface TextareaProps {
  id?: string
  name?: string
  value: string
  onChange: (value: string) => void
  placeholder?: string
  disabled?: boolean
  required?: boolean
  label?: string
  error?: string
  rows?: number
  className?: string
}

// Checkbox Component
export interface CheckboxProps {
  id?: string
  name?: string
  checked: boolean
  onChange: (checked: boolean) => void
  label?: string
  disabled?: boolean
  className?: string
}

// UI Component Interface
export interface UIComponents {
  Input: React.FC<InputProps>
  Button: React.FC<ButtonProps>
  Select: React.FC<SelectProps>
  Form: React.FC<FormProps>
  Textarea: React.FC<TextareaProps>
  Checkbox: React.FC<CheckboxProps>
}
