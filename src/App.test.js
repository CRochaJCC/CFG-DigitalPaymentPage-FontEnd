import { createApp, nextTick } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'
import App from './App.vue'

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
      'Here you can make secure online payments through the ZoomRails platform. To continue, we need to authenticate your identity. If you need assistance, please contact our Customer Experience line.',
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
        json: vi.fn().mockResolvedValue({
          pri_first: 'Alex',
          pri_middle: 'M.',
          pri_last: 'Customer',
          data_bal_total: '1287.65',
          data_bal_principal: '950.00',
          data_bal_interest: '120.45',
          data_bal_court: '40.00',
          data_bal_attorney: '75.00',
          data_bal_nsf: '25.00',
          data_bal_fees: '50.00',
          data_bal_other: '27.20',
          pri_email: null,
          pri_hphone: '4038316336',
        }),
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
    expect(container.querySelector('#payment-title').textContent).toContain(
      'Welcome, Alex M. Customer',
    )
    expect(container.querySelector('.demo-notice')).toBeNull()
    expect(container.querySelector('.verification-layout').classList.contains(
      'payment-flow-layout',
    )).toBe(true)
    expect(container.querySelector('.customer-info')).toBeNull()
  })
})
