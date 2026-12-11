import { describe, expect, it } from 'vitest'
import { validateAccountForm } from './accountFormValidation'

describe('validateAccountForm', () => {
  it('requires an account number', () => {
    const errors = validateAccountForm({
      accountNumber: ' ',
      postalCode: '12345',
      dateOfBirth: '',
    })

    expect(errors.accountNumber).toBe('Account Number is required.')
  })

  it('rejects account numbers longer than 30 characters', () => {
    const errors = validateAccountForm({
      accountNumber: 'A'.repeat(31),
      postalCode: '12345',
      dateOfBirth: '',
    })

    expect(errors.accountNumber).toBe('Account Number must be 30 characters or fewer.')
  })

  it('accepts a 30-character account number and preserves postal code zeros', () => {
    const errors = validateAccountForm({
      accountNumber: 'A'.repeat(30),
      postalCode: '00123',
      dateOfBirth: '',
    })

    expect(errors).toEqual({})
  })

  it('accepts alphanumeric postal codes', () => {
    const errors = validateAccountForm({
      accountNumber: '12345',
      postalCode: 'A1A1A1',
      dateOfBirth: '',
    })

    expect(errors).toEqual({})
  })

  it('rejects postal codes containing non-alphanumeric characters', () => {
    const errors = validateAccountForm({
      accountNumber: '12345',
      postalCode: '12-A45',
      dateOfBirth: '',
    })

    expect(errors.postalCode).toBe('Postal Code can contain letters and numbers only.')
  })

  it('requires at least one alternative detail', () => {
    const errors = validateAccountForm({
      accountNumber: '12345',
      postalCode: '',
      dateOfBirth: '',
    })

    expect(errors.identityDetails).toBe('Enter a Postal Code or select a Date of Birth.')
  })

  it('accepts a valid date of birth without a postal code', () => {
    const errors = validateAccountForm({
      accountNumber: '12345',
      postalCode: '',
      dateOfBirth: '2000-02-29',
    })

    expect(errors).toEqual({})
  })

  it('rejects impossible calendar dates', () => {
    const errors = validateAccountForm({
      accountNumber: '12345',
      postalCode: '',
      dateOfBirth: '2023-02-29',
    })

    expect(errors.dateOfBirth).toBe('Enter a valid Date of Birth.')
  })

  it('rejects a date of birth after the adult eligibility cutoff', () => {
    const errors = validateAccountForm(
      {
        accountNumber: '12345',
        postalCode: '',
        dateOfBirth: '2008-12-03',
      },
      new Date(2026, 11, 2, 12),
    )

    expect(errors.dateOfBirth).toBe('You must be at least 18 years old.')
  })
})
