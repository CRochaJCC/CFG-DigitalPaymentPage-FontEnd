import { createApp, nextTick } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import AccountVerificationForm from './AccountVerificationForm.vue'

describe('AccountVerificationForm', () => {
  let app
  let container
  let onVerified

  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 11, 2, 12))
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: vi.fn().mockResolvedValue({ token: 'test-token', expires_in: 1800 }),
      }),
    )
    onVerified = vi.fn()
    container = document.createElement('div')
    document.body.append(container)
    app = createApp(AccountVerificationForm, { onVerified })
    app.mount(container)
  })

  afterEach(() => {
    app.unmount()
    container.remove()
    vi.unstubAllGlobals()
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
    await Promise.resolve()
    await Promise.resolve()
    await nextTick()
    await Promise.resolve()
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
    expect(container.querySelector('#postal-code').getAttribute('inputmode')).toBe('text')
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

    expect(container.querySelector('[role="status"]').textContent).toContain('verified')
  })

  it('sends the entered identity details and emits the returned token', async () => {
    await enterValue('#account-number', '123456')
    await enterValue('#postal-code', '00123')
    await selectBirthDate(2000, 'February', 29)
    await submitForm()

    expect(fetch).toHaveBeenCalledWith('/api/v1/auth/verify-account', {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        account_number: '123456',
        postal_code: '00123',
        date_of_birth: '2000-02-29',
      }),
    })
    expect(onVerified).toHaveBeenCalledWith('test-token')
    expect(container.querySelector('[role="status"]').textContent).toContain('verified')
  })

  it('sends a null postal code when only date of birth is provided', async () => {
    await enterValue('#account-number', '123456')
    await selectBirthDate(2000, 'February', 29)
    expect(container.querySelector('#date-of-birth').textContent).toContain('2000-02-29')
    await submitForm()

    expect(JSON.parse(fetch.mock.calls[0][1].body)).toEqual({
      account_number: '123456',
      postal_code: null,
      date_of_birth: '2000-02-29',
    })
    expect(container.querySelector('[role="status"]').textContent).toContain('verified')
  })

  it('displays and submits the birth date in the database YYYY-MM-DD format', async () => {
    await enterValue('#account-number', '1006P098')
    await selectBirthDate(1979, 'January', 27)

    expect(container.querySelector('#date-of-birth').textContent).toContain('1979-01-27')

    await submitForm()

    expect(JSON.parse(fetch.mock.calls[0][1].body)).toEqual({
      account_number: '1006P098',
      postal_code: null,
      date_of_birth: '1979-01-27',
    })
  })

  it('displays the API error when account verification fails', async () => {
    fetch.mockResolvedValueOnce({
      ok: false,
      status: 401,
      json: vi.fn().mockResolvedValue({ message: 'Account verification failed.' }),
    })

    await enterValue('#account-number', '123456')
    await enterValue('#postal-code', '00123')
    await submitForm()

    expect(container.querySelector('#verification-error').textContent).toContain(
      'Account verification failed.',
    )
    expect(onVerified).not.toHaveBeenCalled()
  })

  it('displays the customer-service message when the API returns too many attempts', async () => {
    fetch.mockResolvedValueOnce({ ok: false, status: 429 })

    await enterValue('#account-number', '123456')
    await enterValue('#postal-code', '00123')
    await submitForm()

    expect(container.querySelector('#verification-error').textContent).toContain(
      'You have exceeded the maximum number of attempts. Please contact customer service.',
    )
    expect(onVerified).not.toHaveBeenCalled()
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

    expect(container.querySelector('[role="status"]').textContent).toContain('verified')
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

  it('shows an error for a postal code with special characters', async () => {
    await enterValue('#account-number', '123456')
    await enterValue('#postal-code', '12-A45')
    await submitForm()

    expect(container.querySelector('#postal-code-error').textContent).toBe(
      'Postal Code can contain letters and numbers only.',
    )
    expect(container.querySelector('[role="status"]')).toBeNull()
  })
})
