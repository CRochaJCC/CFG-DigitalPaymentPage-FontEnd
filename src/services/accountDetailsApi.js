const mockAccountDetails = {
  data_id: 'DEMO-001',
  pri_first: 'Alex',
  pri_middle: 'M.',
  pri_last: 'Customer',
  company_name: 'Sample Company',
  data_bal_total: 1287.65,
  data_bal_principal: 950,
  data_bal_interest: 120.45,
  data_bal_court: 40,
  data_bal_attorney: 75,
  data_bal_nsf: 25,
  data_bal_fees: 50,
  data_bal_other: 27.2,
  Total_Payment: 250,
  Interest_Stopped: 0,
  StatuteStatus: 'Active',
  Extinguished_Status: 'No',
}

const balanceFields = [
  'data_bal_total',
  'data_bal_principal',
  'data_bal_interest',
  'data_bal_court',
  'data_bal_attorney',
  'data_bal_nsf',
  'data_bal_fees',
  'data_bal_other',
  'Total_Payment',
]

function normalizeAccountDetails(payload) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    throw new Error('The account details service returned an invalid response.')
  }

  if (typeof payload.pri_first !== 'string' || typeof payload.pri_last !== 'string') {
    throw new Error('The account details response is missing the customer name.')
  }

  const balances = {}

  for (const field of balanceFields) {
    const value = payload[field]
    const amount =
      typeof value === 'number'
        ? value
        : typeof value === 'string' && value.trim() !== ''
          ? Number(value)
          : Number.NaN

    if (!Number.isFinite(amount)) {
      throw new Error(`The account details response is missing a valid ${field} amount.`)
    }

    balances[field] = amount
  }

  return { ...payload, ...balances }
}

export async function fetchAccountDetails(token) {
  if (typeof token !== 'string' || token.trim() === '') {
    throw new Error('A verification token is required to retrieve account details.')
  }

  const endpoint = import.meta.env.VITE_ACCOUNT_DETAILS_ENDPOINT?.trim()

  if (!endpoint) {
    if (import.meta.env.DEV) {
      return {
        account: normalizeAccountDetails(mockAccountDetails),
        isMock: true,
      }
    }

    throw new Error('The account details endpoint is not configured.')
  }

  let response

  try {
    response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ token }),
    })
  } catch (error) {
    if (error instanceof TypeError) {
      throw new Error('Unable to reach the account details service.')
    }

    throw error
  }

  let payload

  try {
    payload = await response.json()
  } catch (error) {
    if (error instanceof SyntaxError) {
      throw new Error('The account details service returned an invalid response.')
    }

    throw error
  }

  if (!response.ok) {
    throw new Error(
      typeof payload?.message === 'string'
        ? payload.message
        : `Unable to retrieve account details (status ${response.status}).`,
    )
  }

  return {
    account: normalizeAccountDetails(payload),
    isMock: false,
  }
}
