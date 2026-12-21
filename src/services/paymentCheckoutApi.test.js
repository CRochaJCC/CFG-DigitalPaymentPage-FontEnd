import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  completePaymentCheckout,
  createPaymentCheckout,
  loadZumRailsSdk,
} from './paymentCheckoutApi'

const paymentAttemptId = 'c1c95226-2ea4-4d7f-9f2b-ec8b8b2f6d4e'
const userId = 'f3f3bbdc-2348-42ab-b138-f9dc52e9ffb7'

function jsonResponse(payload, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: vi.fn().mockResolvedValue(payload),
  }
}

function checkoutResponse(overrides = {}) {
  return {
    payment_attempt_id: paymentAttemptId,
    connect_token: 'sandbox-connect-token',
    expires_at: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
    amount: '25.00',
    currency: 'CAD',
    sdk_url: 'https://sandbox-cdn.zumrails.com/sandbox/zumsdk.js',
    ...overrides,
  }
}

afterEach(() => {
  vi.unstubAllGlobals()
  delete window.ZumRailsSDK
})

describe('payment checkout API', () => {
  it('creates a checkout with the verification token and payment selection', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(checkoutResponse(), 201))
    vi.stubGlobal('fetch', fetchMock)

    await expect(
      createPaymentCheckout('verification-token', '25', '2026-12-10', false),
    ).resolves.toMatchObject({
      payment_attempt_id: paymentAttemptId,
      connect_token: 'sandbox-connect-token',
      amount: '25.00',
      currency: 'CAD',
    })

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/v1/account/payment-checkout',
      expect.objectContaining({
        method: 'POST',
        headers: {
          Accept: 'application/json',
          Authorization: 'Bearer verification-token',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: '25.00',
          payment_date: '2026-12-10',
          is_recurring: false,
        }),
      }),
    )
  })

  it('rejects a checkout response that points to an unapproved SDK host', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        jsonResponse(checkoutResponse({ sdk_url: 'https://example.com/sdk.js' }), 201),
      ),
    )

    await expect(
      createPaymentCheckout('verification-token', '25', '2026-12-10', false),
    ).rejects.toThrow('invalid response')
  })

  it('completes only with the SDK userId and the payment attempt ID', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse({
        payment_attempt_id: paymentAttemptId,
        transaction_id: 'd1c95226-2ea4-4d7f-9f2b-ec8b8b2f6d4e',
        status: 'Scheduled',
      }),
    )
    vi.stubGlobal('fetch', fetchMock)

    await expect(
      completePaymentCheckout('verification-token', paymentAttemptId, userId),
    ).resolves.toBeUndefined()

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/v1/account/payment-checkout/complete',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({
          payment_attempt_id: paymentAttemptId,
          user_id: userId,
        }),
      }),
    )
  })

  it('accepts a successful completion response without validating its body', async () => {
    const response = {
      ok: true,
      status: 200,
      json: vi.fn().mockRejectedValue(new SyntaxError('invalid JSON')),
    }
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response))

    await expect(
      completePaymentCheckout('verification-token', paymentAttemptId, userId),
    ).resolves.toBeUndefined()

    expect(response.json).not.toHaveBeenCalled()
  })

  it('rejects a completion response that is not HTTP 200', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(jsonResponse({ message: 'Payment provider unavailable.' }, 202)),
    )

    await expect(
      completePaymentCheckout('verification-token', paymentAttemptId, userId),
    ).rejects.toThrow('Payment provider unavailable.')
  })

  it('does not load an SDK from a URL outside the approved Zūm Rails hosts', async () => {
    await expect(loadZumRailsSdk('https://example.com/sdk.js')).rejects.toThrow(
      'unsupported SDK URL',
    )
  })
})
