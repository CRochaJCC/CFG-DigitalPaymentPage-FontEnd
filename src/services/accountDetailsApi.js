const ACCOUNT_DETAILS_ENDPOINT = '/api/v1/account/details'

const balanceFields = [
  'data_bal_total',
  'data_bal_principal',
  'data_bal_interest',
  'data_bal_court',
  'data_bal_attorney',
  'data_bal_nsf',
  'data_bal_fees',
  'data_bal_other',
]

function normalizeAccountDetails(payload) {
  if (Array.isArray(payload) && payload.length === 0) {
    throw new Error('The account details response did not include an account record.')
  }

  if (Array.isArray(payload) && payload.length > 1) {
    throw new Error('The account details response contains more than one account record.')
  }

  const record = Array.isArray(payload) ? payload[0] : payload

  if (!record || typeof record !== 'object' || Array.isArray(record)) {
    throw new Error('The account details service returned an invalid response.')
  }

  if (typeof record.pri_first !== 'string' || typeof record.pri_last !== 'string') {
    throw new Error('The account details response is missing the customer name.')
  }

  const balances = {}

  for (const field of balanceFields) {
    const value = record[field]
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

  const email = record.pri_email ?? record.email
  const phone = record.pri_hphone ?? record.pri_phone ?? record.phone ?? record.phoneNumber

  return {
    ...record,
    ...balances,
    email: typeof email === 'string' ? email.trim() : '',
    phone: typeof phone === 'string' ? phone.trim() : '',
  }
}

export async function fetchAccountDetails(token) {
  if (typeof token !== 'string' || token.trim() === '') {
    throw new Error('A verification token is required to retrieve account details.')
  }

  const endpoint =
    import.meta.env.VITE_ACCOUNT_DETAILS_ENDPOINT?.trim() || ACCOUNT_DETAILS_ENDPOINT

  let response

  try {
    response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${token.trim()}`,
      },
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
    if (
      typeof payload?.message === 'string' &&
      payload.message.trim() === 'Account details not found.'
    ) {
      throw new Error(
        "We couldn't find account details for your account. Please verify your information or contact our Client Service Department for assistance.",
      )
    }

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
