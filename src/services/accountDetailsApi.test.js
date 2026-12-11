import { afterEach, describe, expect, it, vi } from 'vitest'
import { fetchAccountDetails } from './accountDetailsApi'

const accountDetails = {
  data_id: '123456',
  pri_first: 'Jordan',
  pri_middle: 'A.',
  pri_last: 'Customer',
  company_name: 'Example Company',
  data_bal_total: '1287.65',
  data_bal_principal: '950.00',
  data_bal_interest: '120.45',
  data_bal_court: '40.00',
  data_bal_attorney: '75.00',
  data_bal_nsf: '25.00',
  data_bal_fees: '50.00',
  data_bal_other: '27.20',
  Total_Payment: '250.00',
  Interest_Stopped: 0,
  StatuteStatus: 'Active',
  Extinguished_Status: 'No',
}

describe('fetchAccountDetails', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.unstubAllEnvs()
  })

  it('posts the verification token and parses the flat response', async () => {
    vi.stubEnv('VITE_ACCOUNT_DETAILS_ENDPOINT', '/api/v1/account-details')
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: vi.fn().mockResolvedValue(accountDetails),
    })
    vi.stubGlobal('fetch', fetchMock)

    const result = await fetchAccountDetails('verification-token')

    expect(fetchMock).toHaveBeenCalledWith('/api/v1/account-details', {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ token: 'verification-token' }),
    })
    expect(result.isMock).toBe(false)
    expect(result.account.data_bal_total).toBe(1287.65)
    expect(result.account.pri_first).toBe('Jordan')
    expect(result.account.Total_Payment).toBe(250)
  })

  it('uses clearly-marked sample data in development until the endpoint is configured', async () => {
    vi.stubEnv('VITE_ACCOUNT_DETAILS_ENDPOINT', '')

    const result = await fetchAccountDetails('verification-token')

    expect(result.isMock).toBe(true)
    expect(result.account.data_id).toBe('DEMO-001')
    expect(result.account.data_bal_total).toBe(1287.65)
  })

  it('rejects a flat response with a missing balance amount', async () => {
    vi.stubEnv('VITE_ACCOUNT_DETAILS_ENDPOINT', '/api/v1/account-details')
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: vi.fn().mockResolvedValue({ ...accountDetails, data_bal_interest: null }),
      }),
    )

    await expect(fetchAccountDetails('verification-token')).rejects.toThrow(
      'The account details response is missing a valid data_bal_interest amount.',
    )
  })
})
