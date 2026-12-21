import { afterEach, describe, expect, it, vi } from 'vitest'
import { fetchAccountDetails } from './accountDetailsApi'

const accountDetails = {
  data_id: '123456',
  pri_first: 'Jordan',
  pri_middle: 'A.',
  pri_last: 'Customer',
  pri_email: 'jordan@example.com',
  pri_hphone: '416-555-0100',
  data_bal_total: '1287.65',
  data_bal_principal: '950.00',
  data_bal_interest: '120.45',
  data_bal_court: '40.00',
  data_bal_attorney: '75.00',
  data_bal_nsf: '25.00',
  data_bal_fees: '50.00',
  data_bal_other: '27.20',
}

describe('fetchAccountDetails', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.unstubAllEnvs()
  })

  it('uses the account details endpoint and returns only the total balance', async () => {
    vi.stubEnv('VITE_ACCOUNT_DETAILS_ENDPOINT', '')
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: vi.fn().mockResolvedValue([accountDetails]),
    })
    vi.stubGlobal('fetch', fetchMock)

    const result = await fetchAccountDetails('verification-token')

    expect(fetchMock).toHaveBeenCalledWith('/api/v1/account/details', {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        Authorization: 'Bearer verification-token',
      },
    })
    expect(result.account).toEqual({ data_bal_total: 1287.65 })
  })

  it('rejects a response with a missing total balance amount', async () => {
    vi.stubEnv('VITE_ACCOUNT_DETAILS_ENDPOINT', '/api/v1/account/details')
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: vi.fn().mockResolvedValue([
          { ...accountDetails, data_bal_total: null },
        ]),
      }),
    )

    await expect(fetchAccountDetails('verification-token')).rejects.toThrow(
      'The account details response is missing a valid data_bal_total amount.',
    )
  })

  it('combines multiple balance records without retaining personal or balance details', async () => {
    vi.stubEnv('VITE_ACCOUNT_DETAILS_ENDPOINT', '/api/v1/account/details')
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: vi.fn().mockResolvedValue([accountDetails, accountDetails]),
      }),
    )

    await expect(fetchAccountDetails('verification-token')).resolves.toEqual({
      account: { data_bal_total: 2575.3 },
    })
  })

  it('shows a user-friendly message when the API cannot find account details', async () => {
    vi.stubEnv('VITE_ACCOUNT_DETAILS_ENDPOINT', '/api/v1/account/details')
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 404,
        json: vi.fn().mockResolvedValue({ message: 'Account details not found.' }),
      }),
    )

    await expect(fetchAccountDetails('verification-token')).rejects.toThrow(
      "We couldn't find account details for your account. Please verify your information or contact our Client Service Department for assistance.",
    )
  })
})
