/**
 * Syncfusion UI Component Implementations
 * 
 * Implements UI abstraction layer using Syncfusion components.
 * To switch to a different UI library, create a new implementation folder
 * and update the export in ui/index.ts
 */

import React from 'react'
import { TextBoxComponent } from '@syncfusion/ej2-react-inputs'
import { ButtonComponent, CheckBoxComponent } from '@syncfusion/ej2-react-buttons'
import { DropDownListComponent } from '@syncfusion/ej2-react-dropdowns'
import type { InputProps, ButtonProps, SelectProps, FormProps, TextareaProps, CheckboxProps } from '../types'

// Input Component (Syncfusion TextBox)
export const Input: React.FC<InputProps> = ({
  id,
  name,
  value,
  onChange,
  placeholder,
  type = 'text',
  disabled = false,
  required = false,
  label,
  error,
  className,
}) => {
  return (
    <div className={`e-input-group ${className || ''}`}>
      {label && (
        <label htmlFor={id} className="e-label">
          {label} {required && <span className="e-error">*</span>}
        </label>
      )}
      <TextBoxComponent
        id={id}
        name={name}
        value={value}
        change={(e) => onChange(e.value || '')}
        placeholder={placeholder}
        type={type}
        enabled={!disabled}
        cssClass={error ? 'e-error' : ''}
        floatLabelType="Never"
      />
      {error && (
        <div className="e-error">
          {error}
        </div>
      )}
    </div>
  )
}

// Button Component (Syncfusion Button)
export const Button: React.FC<ButtonProps> = ({
  children,
  onClick,
  type = 'button',
  variant = 'primary',
  disabled = false,
  loading = false,
  className,
}) => {
  const getCssClass = () => {
    const classes = []
    if (variant === 'primary') classes.push('e-primary')
    if (variant === 'danger') classes.push('e-danger')
    if (variant === 'ghost') classes.push('e-outline')
    if (className) classes.push(className)
    return classes.join(' ')
  }

  return (
    <ButtonComponent
      onClick={onClick}
      type={type}
      disabled={disabled || loading}
      cssClass={getCssClass()}
    >
      {loading ? 'Loading...' : children}
    </ButtonComponent>
  )
}

// Select/Dropdown Component (Syncfusion DropDownList)
export const Select: React.FC<SelectProps> = ({
  id,
  name,
  value,
  onChange,
  options,
  placeholder,
  disabled = false,
  required = false,
  label,
  error,
  className,
}) => {
  return (
    <div className={`e-input-group ${className || ''}`}>
      {label && (
        <label htmlFor={id} className="e-label">
          {label} {required && <span className="e-error">*</span>}
        </label>
      )}
      <DropDownListComponent
        id={id}
        name={name}
        value={value}
        change={(e) => onChange(e.value || '')}
        dataSource={options as any}
        fields={{ text: 'label', value: 'value' }}
        placeholder={placeholder}
        enabled={!disabled}
        cssClass={error ? 'e-error' : ''}
      />
      {error && (
        <div className="e-error">
          {error}
        </div>
      )}
    </div>
  )
}

// Form Component (Simple wrapper, Syncfusion doesn't have a specific Form component)
export const Form: React.FC<FormProps> = ({ children, onSubmit, className }) => {
  return (
    <form onSubmit={onSubmit} className={className}>
      {children}
    </form>
  )
}

// Textarea Component (Syncfusion TextBox in multiline mode)
export const Textarea: React.FC<TextareaProps> = ({
  id,
  name,
  value,
  onChange,
  placeholder,
  disabled = false,
  required = false,
  label,
  error,
  rows = 4,
  className,
}) => {
  return (
    <div className={`e-input-group ${className || ''}`}>
      {label && (
        <label htmlFor={id} className="e-label">
          {label} {required && <span className="e-error">*</span>}
        </label>
      )}
      <TextBoxComponent
        id={id}
        name={name}
        value={value}
        change={(e) => onChange(e.value || '')}
        placeholder={placeholder}
        enabled={!disabled}
        multiline={true}
        cssClass={error ? 'e-error' : ''}
        htmlAttributes={{ rows: rows?.toString() || '4' }}
      />
      {error && (
        <div className="e-error">
          {error}
        </div>
      )}
    </div>
  )
}

// Checkbox Component (Syncfusion CheckBox)
export const Checkbox: React.FC<CheckboxProps> = ({
  id,
  name,
  checked,
  onChange,
  label,
  disabled = false,
  className,
}) => {
  return (
    <div className={className}>
      <CheckBoxComponent
        id={id}
        name={name}
        checked={checked}
        change={(e) => onChange(e.checked || false)}
        label={label}
        disabled={disabled}
      />
    </div>
  )
}
