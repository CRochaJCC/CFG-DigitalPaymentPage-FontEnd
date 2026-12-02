import { createApp, nextTick } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import AccountVerificationForm from './AccountVerificationForm.vue'

describe('AccountVerificationForm', () => {
  let app
  let container

  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 11, 2, 12))
    container = document.createElement('div')
    document.body.append(container)
    app = createApp(AccountVerificationForm)
    app.mount(container)
  })

  afterEach(() => {
    app.unmount()
    container.remove()
    vi.useRealTimers()
  })

  async function enterValue(selector, value) {
    const input = container.querySelector(selector)
    input.value = value
    input.dispatchEvent(new Event('input', { bubbles: true }))
    await nextTick()
  }

  async function submitForm() {
    container.querySelector('form').dispatchEvent(
      new Event('submit', { bubbles: true, cancelable: true }),
    )
    await nextTick()
  }

  async function selectBirthDate(year, month, day) {
    container.querySelector('.date-selection-trigger').click()
    await nextTick()
    expect(container.querySelector('.date-picker-years')).not.toBeNull()

    container.querySelector(`[aria-label="Choose year ${year}"]`).click()
    await nextTick()
    expect(container.querySelector('.date-picker-months')).not.toBeNull()

    container.querySelector(`[aria-label="Choose ${month}"]`).click()
    await nextTick()
    expect(container.querySelector('.date-picker-calendar')).not.toBeNull()

    container.querySelector(`[aria-label="Choose ${month} ${day}, ${year}"]`).click()
    await nextTick()
  }

  it('renders the three fields and limits Account Number to 30 characters', () => {
    expect(container.querySelector('label[for="account-number"]').textContent).toContain(
      'Account Number',
    )
    expect(container.querySelector('#account-number').getAttribute('maxlength')).toBe('30')
    expect(container.querySelector('#account-number').required).toBe(true)
    expect(container.querySelector('#postal-code').getAttribute('inputmode')).toBe('numeric')
    expect(container.querySelector('#date-of-birth').getAttribute('aria-haspopup')).toBe('dialog')
    expect(container.querySelector('button[type="submit"]').textContent).toContain('Validate')
  })

  it('shows errors when account number and both alternative details are missing', async () => {
    await submitForm()

    expect(container.querySelector('#account-number-error').textContent).toBe(
      'Account Number is required.',
    )
    expect(container.querySelector('#identity-details-error').textContent).toBe(
      'Enter a Postal Code or select a Date of Birth.',
    )
    expect(container.querySelector('[role="status"]')).toBeNull()
  })

  it('clears the previous result when the customer edits the form', async () => {
    await submitForm()
    await enterValue('#account-number', '123456')
    await enterValue('#postal-code', '00123')

    expect(container.querySelector('[role="status"]')).toBeNull()
    expect(container.querySelector('#account-number-error')).toBeNull()

    await submitForm()

    expect(container.querySelector('[role="status"]').textContent).toContain(
      'passed form validation',
    )
  })

  it('passes local validation with a postal code and no date of birth', async () => {
    await enterValue('#account-number', '123456')
    await enterValue('#postal-code', '00123')
    await submitForm()

    expect(container.querySelector('[role="status"]').textContent).toContain(
      'passed form validation',
    )
  })

  it('passes local validation with a date of birth and no postal code', async () => {
    await enterValue('#account-number', '123456')
    await selectBirthDate(2000, 'February', 29)
    expect(container.querySelector('#date-of-birth').textContent).toContain('02/29/2000')
    await submitForm()

    expect(container.querySelector('[role="status"]').textContent).toContain(
      'passed form validation',
    )
  })

  it('only shows eligible years and allows the exact adult cutoff date', async () => {
    container.querySelector('.date-selection-trigger').click()
    await nextTick()

    const availableYears = Array.from(
      container.querySelectorAll('.date-picker-years button'),
      (button) => Number(button.textContent),
    )
    expect(availableYears[0]).toBe(2008)
    expect(availableYears).not.toContain(2009)

    await selectBirthDate(2008, 'December', 2)
    await enterValue('#account-number', '123456')
    await submitForm()

    expect(container.querySelector('[role="status"]').textContent).toContain(
      'passed form validation',
    )
  })

  it('disables days after the adult cutoff in the cutoff month', async () => {
    container.querySelector('.date-selection-trigger').click()
    await nextTick()
    container.querySelector('[aria-label="Choose year 2008"]').click()
    await nextTick()
    container.querySelector('[aria-label="Choose December"]').click()
    await nextTick()

    expect(
      container.querySelector('[aria-label="Choose December 2, 2008"]').disabled,
    ).toBe(false)
    expect(
      container.querySelector('[aria-label="Choose December 3, 2008"]').disabled,
    ).toBe(true)
  })

  it('recalculates the available year when the date changes', async () => {
    vi.setSystemTime(new Date(2027, 0, 1, 12))
    container.querySelector('.date-selection-trigger').click()
    await nextTick()

    const availableYears = Array.from(
      container.querySelectorAll('.date-picker-years button'),
      (button) => Number(button.textContent),
    )
    expect(availableYears[0]).toBe(2009)
    expect(availableYears).not.toContain(2010)
  })

  it('shows an error for a postal code with non-digit characters', async () => {
    await enterValue('#account-number', '123456')
    await enterValue('#postal-code', '12A45')
    await submitForm()

    expect(container.querySelector('#postal-code-error').textContent).toBe(
      'Postal Code can contain digits only.',
    )
    expect(container.querySelector('[role="status"]')).toBeNull()
  })
})
