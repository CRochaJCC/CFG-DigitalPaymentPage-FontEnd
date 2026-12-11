const VERIFY_ACCOUNT_ENDPOINT = '/api/v1/auth/verify-account'

export async function verifyAccount({ accountNumber, postalCode, dateOfBirth }) {
  let response

  try {
    response = await fetch(VERIFY_ACCOUNT_ENDPOINT, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        account_number: accountNumber.trim(),
        postal_code: postalCode || null,
        date_of_birth: dateOfBirth || null,
      }),
    })
  } catch (error) {
    if (error instanceof TypeError) {
      throw new Error('Unable to reach the account verification service. Check that the API is running.')
    }

    throw error
  }

  if (response.status === 429) {
    throw new Error('You have exceeded the maximum number of attempts. Please contact customer service.')
  }

  let payload

  try {
    payload = await response.json()
  } catch (error) {
    if (error instanceof SyntaxError) {
      throw new Error('The account verification service returned an invalid response.')
    }

    throw error
  }

  if (!response.ok) {
    throw new Error(
      typeof payload?.message === 'string'
        ? payload.message
        : `Account verification failed with status ${response.status}.`,
    )
  }

  if (typeof payload?.token !== 'string' || payload.token.length === 0) {
    throw new Error('The account verification response did not include a token.')
  }

  return payload.token
}
