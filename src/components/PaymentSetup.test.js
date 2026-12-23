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
  data_bal_total: 1287.65,
}

describe('PaymentSetup', () => {
  let app
  let container
  let onContinue
  let onLogout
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
    onLogout = vi.fn()
    app = createApp(PaymentSetup, {
      account,
      verificationToken: 'verification-token',
      onContinue,
      onLogout,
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

  it('shows only the total balance and no personal or balance breakdown details', async () => {
    expect(container.querySelector('#payment-title').textContent).toBe('Account summary')
    expect(container.querySelector('.summary-amount').textContent).toBe('$1,287.65')
    expect(container.querySelector('.summary-label').textContent).toBe('Total balance')
    expect(container.querySelector('#balance-details')).toBeNull()
    expect(container.querySelector('.demo-notice')).toBeNull()
    expect(container.textContent).not.toContain('Jordan')
    expect(container.textContent).not.toContain('Principal')
    expect(container.textContent).not.toContain('Attorney fees')
    expect(container.querySelector('.account-summary-exit').textContent.trim()).toBe('Exit')

    container.querySelector('.account-summary-exit').click()
    expect(onLogout).toHaveBeenCalledOnce()
  })

  it('allows a positive one-time payment below the previous minimum', async () => {
    const amountInput = container.querySelector('#payment-amount')

    expect(amountInput.min).toBe('0.01')
    expect(amountInput.max).toBe('')
    await enterValue('#payment-amount', '0.01')
    await submitPayment()
    await flushAsync()

    expect(onContinue).toHaveBeenCalledWith({
      type: 'one-time',
      amount: 0.01,
      paymentDate: '2026-12-10',
    })
    expect(createPaymentCheckout).toHaveBeenCalledWith(
      'verification-token',
      0.01,
      '2026-12-10',
      false,
    )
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
    expect(Object.keys(sdkCallbacks).sort()).toEqual(
      ['token', 'onLoad', 'onSuccess', 'onError', 'onButtonClose'].sort(),
    )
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
    expect(container.querySelector('.payment-success').textContent).toContain(
      'Your payment was scheduled successfully',
    )
    expect(container.querySelector('.payment-success-image').getAttribute('role')).toBe('img')
    expect(container.querySelector('.payment-success-copy').textContent).toContain('$50.00')
    expect(container.querySelector('.payment-setup')).toBeNull()
    expect(container.querySelector('.payment-success-exit').textContent.trim()).toBe('Exit')

    container.querySelector('.payment-success-exit').click()
    expect(onLogout).toHaveBeenCalledOnce()
  })

  it('shows the contact message when payment completion fails', async () => {
    completePaymentCheckout.mockRejectedValueOnce(
      new Error('Payment provider temporarily unavailable.'),
    )
    await enterValue('#payment-amount', '50')
    await submitPayment()
    await flushAsync()

    const sdkCallbacks = sdk.init.mock.calls[0][0]
    sdkCallbacks.onLoad()
    await sdkCallbacks.onSuccess({ userId: 'f3f3bbdc-2348-42ab-b138-f9dc52e9ffb7' })
    await flushAsync()

    expect(container.querySelector('[role="alert"]').textContent).toBe(
      'Your payment could not be completed. Please contact 1-888-316-2369 for assistance.',
    )
    expect(container.querySelector('.payment-success')).toBeNull()
  })

  it('allows a one-time payment above the total balance', async () => {
    await enterValue('#payment-amount', '1287.66')
    await submitPayment()

    expect(container.querySelector('[role="alert]')).toBeNull()
    expect(onContinue).toHaveBeenCalledWith({
      type: 'one-time',
      amount: 1287.66,
      paymentDate: '2026-12-10',
    })
    expect(createPaymentCheckout).toHaveBeenCalledWith(
      'verification-token',
      1287.66,
      '2026-12-10',
      false,
    )
  })

  it('allows dates up to 30 calendar days ahead and displays the full selected date', async () => {
    container.querySelector('input[value="recurring"]').click()
    await nextTick()

    container.querySelector('#payment-start-date').click()
    await nextTick()

    expect(container.querySelector('.date-picker-heading h2').textContent).toBe('December 2026')
    expect(container.querySelector('[aria-label="Choose December 9, 2026"]').disabled).toBe(true)
    expect(container.querySelector('[aria-label="Choose December 10, 2026"]').disabled).toBe(false)
    expect(container.querySelector('[aria-label="Choose December 31, 2026"]').disabled).toBe(false)
    expect(container.querySelector('[aria-label="Next month"]').disabled).toBe(false)
    container.querySelector('[aria-label="Next month"]').click()
    await nextTick()

    expect(container.querySelector('.date-picker-heading h2').textContent).toBe('January 2027')
    expect(container.querySelector('[aria-label="Choose January 9, 2027"]').disabled).toBe(false)
    expect(container.querySelector('[aria-label="Choose January 10, 2027"]').disabled).toBe(true)
    container.querySelector('[aria-label="Choose January 9, 2027"]').click()
    await nextTick()
    expect(container.querySelector('#payment-start-date').textContent).toContain('January 9, 2027')
    await enterValue('#payment-amount', '50')
    await submitPayment()
    await flushAsync()

    expect(onContinue).toHaveBeenCalledWith({
      type: 'recurring',
      amount: 50,
      paymentDate: '2027-01-09',
      startDate: '2027-01-09',
    })
    expect(createPaymentCheckout).toHaveBeenCalledWith(
      'verification-token',
      50,
      '2027-01-09',
      true,
    )
  })

  it('defaults the recurring payment date to today', async () => {
    container.querySelector('input[value="recurring"]').click()
    await nextTick()
    await enterValue('#payment-amount', '50')
    await submitPayment()
    await flushAsync()

    expect(container.querySelector('#payment-start-date').textContent).toContain(
      'December 10, 2026',
    )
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
