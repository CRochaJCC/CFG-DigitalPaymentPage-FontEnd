import { createApp, nextTick } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  completePaymentCheckout,
  createPaymentCheckout,
  loadZumRailsSdk,
} from './services/paymentCheckoutApi'
import App from './App.vue'

vi.mock('./services/paymentCheckoutApi', () => ({
  completePaymentCheckout: vi.fn(),
  createPaymentCheckout: vi.fn(),
  loadZumRailsSdk: vi.fn(),
}))

describe('application shell', () => {
  let app
  let container

  afterEach(() => {
    app?.unmount()
    container?.remove()
    vi.unstubAllGlobals()
  })

  it('renders the welcome information before the verification form and the accessible banner', () => {
    container = document.createElement('div')
    document.body.append(container)
    app = createApp(App)
    app.mount(container)

    const banner = container.querySelector('.site-banner')
    const welcome = container.querySelector('.customer-info')
    const form = container.querySelector('.form-card')

    expect(banner).not.toBeNull()
    expect(welcome).not.toBeNull()
    expect(form).not.toBeNull()
    expect(banner.getAttribute('role')).toBe('img')
    expect(banner.getAttribute('aria-label')).toBe(
      'Canaccede Financial Group. We are here to help.',
    )
    expect(welcome.querySelector('h1')?.textContent).toBe('Welcome to the payment portal')
    expect(welcome.querySelector('p')?.textContent.replace(/\s+/g, ' ').trim()).toBe(
      'Here you can make secure online payments through the Zum Rails platform. To continue, we need to authenticate your identity. If you need assistance, please contact our Customer Experience line.',
    )
    expect(welcome.getAttribute('lang')).toBe('en')
    expect(welcome.compareDocumentPosition(form) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(banner.compareDocumentPosition(form) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(container.querySelector('img')).toBeNull()
  })

  it('shows payment setup after verification and retrieving account details', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: vi.fn().mockResolvedValue({ token: 'verification-token', expires_in: 1800 }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: vi.fn().mockResolvedValue({ data_bal_total: '1287.65' }),
      })
    vi.stubGlobal('fetch', fetchMock)

    container = document.createElement('div')
    document.body.append(container)
    app = createApp(App)
    app.mount(container)

    for (const [selector, value] of [
      ['#account-number', '123456'],
      ['#postal-code', 'A1A1A1'],
    ]) {
      const input = container.querySelector(selector)
      input.value = value
      input.dispatchEvent(new Event('input', { bubbles: true }))
      await nextTick()
    }

    container.querySelector('form').dispatchEvent(
      new Event('submit', { bubbles: true, cancelable: true }),
    )

    for (let index = 0; index < 6; index += 1) {
      await Promise.resolve()
    }
    await nextTick()

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/v1/auth/verify-account',
      expect.objectContaining({ method: 'POST' }),
    )
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/v1/account/details',
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({
          Authorization: 'Bearer verification-token',
        }),
      }),
    )
    expect(container.querySelector('#payment-title').textContent).toBe('Account summary')
    expect(container.querySelector('.summary-amount').textContent).toBe('$1,287.65')
    expect(container.textContent).not.toContain('Alex')
    expect(container.textContent).not.toContain('950.00')
    expect(container.querySelector('.demo-notice')).toBeNull()
    expect(container.querySelector('.verification-layout').classList.contains(
      'payment-flow-layout',
    )).toBe(true)
    expect(container.querySelector('.customer-info')).toBeNull()
  })

  it('returns to login after exiting the successful payment screen', async () => {
    const sdk = { init: vi.fn() }
    createPaymentCheckout.mockResolvedValue({
      payment_attempt_id: 'c1c95226-2ea4-4d7f-9f2b-ec8b8b2f6d4e',
      connect_token: 'sandbox-connect-token',
      expires_at: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
      amount: '50.00',
      currency: 'CAD',
      sdk_url: 'https://sandbox-cdn.zumrails.com/sandbox/zumsdk.js',
    })
    loadZumRailsSdk.mockResolvedValue(sdk)
    completePaymentCheckout.mockResolvedValue({})

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: vi.fn().mockResolvedValue({ token: 'verification-token', expires_in: 1800 }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: vi.fn().mockResolvedValue({ data_bal_total: '1287.65' }),
      })
    vi.stubGlobal('fetch', fetchMock)

    container = document.createElement('div')
    document.body.append(container)
    app = createApp(App)
    app.mount(container)

    for (const [selector, value] of [
      ['#account-number', '123456'],
      ['#postal-code', 'A1A1A1'],
    ]) {
      const input = container.querySelector(selector)
      input.value = value
      input.dispatchEvent(new Event('input', { bubbles: true }))
      await nextTick()
    }

    container.querySelector('form').dispatchEvent(
      new Event('submit', { bubbles: true, cancelable: true }),
    )
    for (let index = 0; index < 6; index += 1) {
      await Promise.resolve()
    }
    await nextTick()

    const amountInput = container.querySelector('#payment-amount')
    amountInput.value = '50'
    amountInput.dispatchEvent(new Event('input', { bubbles: true }))
    await nextTick()
    container.querySelector('.payment-form').dispatchEvent(
      new Event('submit', { bubbles: true, cancelable: true }),
    )
    for (let index = 0; index < 6; index += 1) {
      await Promise.resolve()
    }
    await nextTick()

    const callbacks = sdk.init.mock.calls[0][0]
    callbacks.onLoad()
    await callbacks.onSuccess({ userId: 'f3f3bbdc-2348-42ab-b138-f9dc52e9ffb7' })
    await nextTick()
    expect(container.querySelector('.payment-success')).not.toBeNull()

    container.querySelector('.payment-success-exit').click()
    await nextTick()

    expect(container.querySelector('.customer-info')).not.toBeNull()
    expect(container.querySelector('.form-card')).not.toBeNull()
    expect(container.querySelector('.payment-success')).toBeNull()
  })
})
