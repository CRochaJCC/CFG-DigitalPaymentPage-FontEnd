import { createApp, nextTick } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  completePaymentCheckout,
  createPaymentCheckout,
  loadZumRailsSdk,
} from '../services/paymentCheckoutApi'
import PaymentSetup from './PaymentSetup.vue'

vi.mock('../services/paymentCheckoutApi', () => ({
  completePaymentCheckout: vi.fn(),
  createPaymentCheckout: vi.fn(),
  loadZumRailsSdk: vi.fn(),
}))

const account = {
  pri_first: 'Jordan',
  pri_middle: 'A.',
  pri_last: 'Customer',
  data_bal_total: 1287.65,
  data_bal_principal: 950,
  data_bal_interest: 120.45,
  data_bal_court: 40,
  data_bal_attorney: 75,
  data_bal_nsf: 25,
  data_bal_fees: 50,
  data_bal_other: 27.2,
  Total_Payment: 250,
}

describe('PaymentSetup', () => {
  let app
  let container
  let onContinue
  let sdk

  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 11, 10, 12))
    vi.clearAllMocks()
    sdk = { init: vi.fn() }
    createPaymentCheckout.mockResolvedValue({
      payment_attempt_id: 'c1c95226-2ea4-4d7f-9f2b-ec8b8b2f6d4e',
      connect_token: 'sandbox-connect-token',
      expires_at: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
      amount: '50.00',
      currency: 'CAD',
      sdk_url: 'https://sandbox-cdn.zumrails.com/sandbox/zumsdk.js',
    })
    loadZumRailsSdk.mockResolvedValue(sdk)
    completePaymentCheckout.mockResolvedValue({
      payment_attempt_id: 'c1c95226-2ea4-4d7f-9f2b-ec8b8b2f6d4e',
      transaction_id: 'd1c95226-2ea4-4d7f-9f2b-ec8b8b2f6d4e',
      status: 'Scheduled',
    })
    container = document.createElement('div')
    document.body.append(container)
    onContinue = vi.fn()
    app = createApp(PaymentSetup, {
      account,
      verificationToken: 'verification-token',
      isMock: true,
      onContinue,
    })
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

  async function submitPayment() {
    container.querySelector('form').dispatchEvent(
      new Event('submit', { bubbles: true, cancelable: true }),
    )
    await nextTick()
  }

  async function flushAsync() {
    for (let index = 0; index < 6; index += 1) {
      await Promise.resolve()
    }
    await nextTick()
  }

  it('shows the customer name, debt total, and expandable balance breakdown', async () => {
    expect(container.querySelector('#payment-title').textContent).toContain(
      'Welcome, Jordan A. Customer',
    )
    expect(container.querySelector('.summary-amount').textContent).toBe('$1,287.65')
    expect(container.querySelector('.demo-notice')).not.toBeNull()
    expect(container.querySelector('#balance-details')).toBeNull()
    expect(container.querySelector('.debt-summary').classList.contains('details-expanded')).toBe(
      false,
    )

    container.querySelector('.info-button').click()
    await nextTick()

    expect(container.querySelector('.debt-summary').classList.contains('details-expanded')).toBe(
      true,
    )
    expect(container.querySelector('#balance-details').textContent).toContain('Principal')
    expect(container.querySelector('#balance-details').textContent).toContain('Interest')
    expect(container.querySelector('#balance-details').textContent).toContain('Other charges')
    expect(container.querySelector('#balance-details').textContent).not.toContain('Total paid to date')
    expect(container.textContent).not.toContain('StatuteStatus')
  })

  it('uses the $50 minimum when the balance is at least $1,000', () => {
    const amountInput = container.querySelector('#payment-amount')

    expect(amountInput.min).toBe('50')
    expect(container.querySelector('#minimum-payment-help').textContent).toContain('$50.00')
    expect(amountInput.max).toBe('1287.65')
  })

  it('continues with a valid one-time payment amount', async () => {
    expect(container.querySelector('#payment-start-date')).toBeNull()
    await enterValue('#payment-amount', '50')
    await submitPayment()
    await flushAsync()

    expect(onContinue).toHaveBeenCalledWith({
      type: 'one-time',
      amount: 50,
      paymentDate: '2026-12-10',
    })
    expect(createPaymentCheckout).toHaveBeenCalledWith(
      'verification-token',
      50,
      '2026-12-10',
      false,
    )
    expect(loadZumRailsSdk).toHaveBeenCalledWith(
      'https://sandbox-cdn.zumrails.com/sandbox/zumsdk.js',
    )
    expect(sdk.init).toHaveBeenCalledWith(
      expect.objectContaining({ token: 'sandbox-connect-token' }),
    )

    const sdkCallbacks = sdk.init.mock.calls[0][0]
    sdkCallbacks.onLoad()
    await nextTick()
    expect(container.querySelector('[role="status"]').textContent).toContain(
      'Complete the steps in the secure Zūm Rails window.',
    )

    await sdkCallbacks.onSuccess({ userId: 'f3f3bbdc-2348-42ab-b138-f9dc52e9ffb7' })
    await flushAsync()
    expect(completePaymentCheckout).toHaveBeenCalledWith(
      'verification-token',
      'c1c95226-2ea4-4d7f-9f2b-ec8b8b2f6d4e',
      'f3f3bbdc-2348-42ab-b138-f9dc52e9ffb7',
    )
    expect(container.querySelector('[role="status"]').textContent).toContain(
      'Your payment was submitted successfully.',
    )
  })

  it('requires the minimum payment and caps it at the account balance', async () => {
    await enterValue('#payment-amount', '49.99')
    await submitPayment()

    expect(container.querySelector('[role="alert"]').textContent).toContain(
      'minimum payment is $50.00',
    )
    expect(onContinue).not.toHaveBeenCalled()

    await enterValue('#payment-amount', '1287.66')
    await submitPayment()

    expect(container.querySelector('[role="alert"]').textContent).toContain(
      'cannot exceed the total balance',
    )
    expect(onContinue).not.toHaveBeenCalled()
  })

  it('shows the current month and uses the selected day as the recurring payment date', async () => {
    container.querySelector('input[value="recurring"]').click()
    await nextTick()

    container.querySelector('#payment-start-date').click()
    await nextTick()

    expect(container.querySelector('.date-picker-heading h2').textContent).toBe('December 2026')
    expect(container.querySelector('[aria-label="Choose December 9, 2026"]').disabled).toBe(true)
    expect(container.querySelector('[aria-label="Choose December 10, 2026"]').disabled).toBe(false)
    expect(container.querySelector('[aria-label="Choose December 31, 2026"]').disabled).toBe(false)
    expect(container.querySelector('[aria-label="Next month"]')).toBeNull()
    container.querySelector('[aria-label="Choose December 31, 2026"]').click()
    await nextTick()
    await enterValue('#payment-amount', '50')
    await submitPayment()
    await flushAsync()

    expect(onContinue).toHaveBeenCalledWith({
      type: 'recurring',
      amount: 50,
      paymentDate: '2026-12-31',
      startDate: '2026-12-31',
    })
    expect(createPaymentCheckout).toHaveBeenCalledWith(
      'verification-token',
      50,
      '2026-12-31',
      true,
    )
  })

  it('defaults the recurring payment date to today', async () => {
    container.querySelector('input[value="recurring"]').click()
    await nextTick()
    await enterValue('#payment-amount', '50')
    await submitPayment()
    await flushAsync()

    expect(container.querySelector('#payment-start-date').textContent).toContain('Day 10')
    expect(createPaymentCheckout).toHaveBeenCalledWith(
      'verification-token',
      50,
      '2026-12-10',
      true,
    )
    expect(onContinue).toHaveBeenCalledWith({
      type: 'recurring',
      amount: 50,
      paymentDate: '2026-12-10',
      startDate: '2026-12-10',
    })
  })
})
