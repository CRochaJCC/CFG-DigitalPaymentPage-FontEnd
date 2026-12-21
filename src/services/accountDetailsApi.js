const ACCOUNT_DETAILS_ENDPOINT = '/api/v1/account/details'

function normalizeAccountDetails(payload) {
  const records = Array.isArray(payload) ? payload : [payload]

  if (records.length === 0) {
    throw new Error('The account details response did not include an account record.')
  }

  const totalBalance = records.reduce((total, record) => {
    if (!record || typeof record !== 'object' || Array.isArray(record)) {
      throw new Error('The account details service returned an invalid response.')
    }

    const value = record.data_bal_total
    const amount =
      typeof value === 'number'
        ? value
        : typeof value === 'string' && value.trim() !== ''
          ? Number(value)
          : Number.NaN

    if (!Number.isFinite(amount)) {
      throw new Error('The account details response is missing a valid data_bal_total amount.')
    }

    return total + amount
  }, 0)

  return { data_bal_total: totalBalance }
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

  return { account: normalizeAccountDetails(payload) }
}
