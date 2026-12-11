import { isAdultDateOfBirth, isValidCalendarDate } from './dateOfBirth'

export function validateAccountForm(
  { accountNumber, postalCode, dateOfBirth },
  today = new Date(),
) {
  const errors = {}
  const hasPostalCode = postalCode.length > 0
  const hasDateOfBirth = dateOfBirth.length > 0

  if (accountNumber.trim().length === 0) {
    errors.accountNumber = 'Account Number is required.'
  } else if (accountNumber.length > 30) {
    errors.accountNumber = 'Account Number must be 30 characters or fewer.'
  }

  if (hasPostalCode && !/^[a-zA-Z0-9]+$/.test(postalCode)) {
    errors.postalCode = 'Postal Code can contain letters and numbers only.'
  }

  if (hasDateOfBirth && !isValidCalendarDate(dateOfBirth)) {
    errors.dateOfBirth = 'Enter a valid Date of Birth.'
  } else if (hasDateOfBirth && !isAdultDateOfBirth(dateOfBirth, today)) {
    errors.dateOfBirth = 'You must be at least 18 years old.'
  }

  if (!hasPostalCode && !hasDateOfBirth) {
    errors.identityDetails = 'Enter a Postal Code or select a Date of Birth.'
  }

  return errors
}
