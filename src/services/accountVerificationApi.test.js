import { afterEach, describe, expect, it, vi } from 'vitest'
import { verifyAccount } from './accountVerificationApi'

describe('verifyAccount', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('posts the expected JSON fields and returns the API token', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: vi.fn().mockResolvedValue({ token: 'test-token', expires_in: 1800 }),
    })
    vi.stubGlobal('fetch', fetchMock)

    const token = await verifyAccount({
      accountNumber: ' 123456 ',
      postalCode: '00123',
      dateOfBirth: '2000-02-29',
    })

    expect(fetchMock).toHaveBeenCalledWith('/api/v1/auth/verify-account', {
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
    expect(token).toBe('test-token')
  })

  it('sends null for the optional identity field that was not provided', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: vi.fn().mockResolvedValue({ token: 'test-token' }),
    })
    vi.stubGlobal('fetch', fetchMock)

    await verifyAccount({
      accountNumber: '123456',
      postalCode: '',
      dateOfBirth: '2000-02-29',
    })

    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({
      account_number: '123456',
      postal_code: null,
      date_of_birth: '2000-02-29',
    })
  })

  it('surfaces an API error message', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 401,
        json: vi.fn().mockResolvedValue({ message: 'Account verification failed.' }),
      }),
    )

    await expect(
      verifyAccount({
        accountNumber: '123456',
        postalCode: '00123',
        dateOfBirth: '',
      }),
    ).rejects.toThrow('Account verification failed.')
  })

  it('shows the customer-service message when the API blocks further attempts', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 429 }))

    await expect(
      verifyAccount({
        accountNumber: '123456',
        postalCode: '00123',
        dateOfBirth: '',
      }),
    ).rejects.toThrow('You have exceeded the maximum number of attempts. Please contact customer service.')
  })
})
