const PAYMENT_CHECKOUT_ENDPOINT = '/api/v1/account/payment-checkout'
const COMPLETE_PAYMENT_CHECKOUT_ENDPOINT = `${PAYMENT_CHECKOUT_ENDPOINT}/complete`
const UUID_PATTERN = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i
const ALLOWED_SDK_URLS = new Set([
  'https://sandbox-cdn.zumrails.com/sandbox/zumsdk.js',
  'https://cdn.zumrails.com/production/zumsdk.js',
])
const sdkLoadPromises = new Map()

function firstValidationError(payload) {
  if (!payload?.errors || typeof payload.errors !== 'object') {
    return null
  }

  for (const errors of Object.values(payload.errors)) {
    if (Array.isArray(errors) && typeof errors[0] === 'string') {
      return errors[0]
    }
  }

  return null
}

async function readJsonResponse(response, serviceName) {
  try {
    return await response.json()
  } catch (error) {
    if (error instanceof SyntaxError) {
      throw new Error(`The ${serviceName} returned an invalid response.`)
    }

    throw error
  }
}

function normalizeCheckout(payload) {
  if (
    !payload ||
    typeof payload !== 'object' ||
    typeof payload.payment_attempt_id !== 'string' ||
    !UUID_PATTERN.test(payload.payment_attempt_id) ||
    typeof payload.connect_token !== 'string' ||
    payload.connect_token === '' ||
    typeof payload.expires_at !== 'string' ||
    typeof payload.currency !== 'string' ||
    !/^[A-Z]{3}$/.test(payload.currency) ||
    !ALLOWED_SDK_URLS.has(payload.sdk_url)
  ) {
    throw new Error('The payment checkout service returned an invalid response.')
  }

  const amount = Number(payload.amount)
  const expiresAt = Date.parse(payload.expires_at)

  if (!Number.isFinite(amount) || amount <= 0 || !Number.isFinite(expiresAt)) {
    throw new Error('The payment checkout service returned an invalid response.')
  }

  if (expiresAt <= Date.now()) {
    throw new Error('The checkout session expired. Select Continue to request a new one.')
  }

  return {
    payment_attempt_id: payload.payment_attempt_id,
    connect_token: payload.connect_token,
    expires_at: payload.expires_at,
    amount: amount.toFixed(2),
    currency: payload.currency,
    sdk_url: payload.sdk_url,
  }
}

export async function createPaymentCheckout(token, amount, paymentDate, isRecurring) {
  if (typeof token !== 'string' || token.trim() === '') {
    throw new Error('A verification token is required to create a payment checkout.')
  }

  const amountValue = String(amount).trim()
  if (!/^\d+(?:\.\d{1,2})?$/.test(amountValue) || Number(amountValue) <= 0) {
    throw new Error('Enter a valid payment amount with no more than two decimal places.')
  }

  const parsedPaymentDate =
    typeof paymentDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(paymentDate)
      ? new Date(`${paymentDate}T00:00:00.000Z`)
      : null
  if (
    !parsedPaymentDate ||
    Number.isNaN(parsedPaymentDate.getTime()) ||
    parsedPaymentDate.toISOString().slice(0, 10) !== paymentDate
  ) {
    throw new Error('Select a valid payment date.')
  }

  if (typeof isRecurring !== 'boolean') {
    throw new Error('Select whether this payment is recurring.')
  }

  let response
  try {
    response = await fetch(PAYMENT_CHECKOUT_ENDPOINT, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${token.trim()}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: Number(amountValue).toFixed(2),
        payment_date: paymentDate,
        is_recurring: isRecurring,
      }),
    })
  } catch (error) {
    if (error instanceof TypeError) {
      throw new Error('Unable to reach the payment checkout service.')
    }

    throw error
  }

  const payload = await readJsonResponse(response, 'payment checkout service')
  if (!response.ok) {
    throw new Error(
      firstValidationError(payload) ||
        (typeof payload?.message === 'string'
          ? payload.message
          : `Unable to create a payment checkout (status ${response.status}).`),
    )
  }

  return normalizeCheckout(payload)
}

export async function completePaymentCheckout(token, paymentAttemptId, userId) {
  if (typeof token !== 'string' || token.trim() === '') {
    throw new Error('A verification token is required to complete a payment checkout.')
  }

  if (typeof paymentAttemptId !== 'string' || !UUID_PATTERN.test(paymentAttemptId)) {
    throw new Error('The payment attempt identifier is invalid.')
  }

  if (typeof userId !== 'string' || !UUID_PATTERN.test(userId)) {
    throw new Error('The Zūm Rails user identifier is invalid.')
  }

  let response
  try {
    response = await fetch(COMPLETE_PAYMENT_CHECKOUT_ENDPOINT, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${token.trim()}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        payment_attempt_id: paymentAttemptId,
        user_id: userId,
      }),
    })
  } catch (error) {
    if (error instanceof TypeError) {
      throw new Error('Unable to reach the payment completion service.')
    }

    throw error
  }

  const payload = await readJsonResponse(response, 'payment completion service')
  if (!response.ok) {
    throw new Error(
      firstValidationError(payload) ||
        (typeof payload?.message === 'string'
          ? payload.message
          : `Unable to complete the payment (status ${response.status}).`),
    )
  }

  const hasTransactionId =
    typeof payload?.transaction_id === 'string' && UUID_PATTERN.test(payload.transaction_id)
  const hasSubscriptionId =
    typeof payload?.subscription_id === 'string' && UUID_PATTERN.test(payload.subscription_id)

  if (
    !payload ||
    typeof payload !== 'object' ||
    payload.payment_attempt_id !== paymentAttemptId ||
    typeof payload.status !== 'string' ||
    payload.status === '' ||
    (!hasTransactionId && !hasSubscriptionId)
  ) {
    throw new Error('The payment completion service returned an invalid response.')
  }

  return payload
}

export function loadZumRailsSdk(sdkUrl) {
  if (!ALLOWED_SDK_URLS.has(sdkUrl)) {
    return Promise.reject(new Error('The payment checkout service returned an unsupported SDK URL.'))
  }

  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return Promise.reject(new Error('The secure payment SDK is only available in a browser.'))
  }

  const existingSdk = window.ZumRailsSDK
  if (existingSdk && typeof existingSdk.init === 'function') {
    return Promise.resolve(existingSdk)
  }

  const pendingLoad = sdkLoadPromises.get(sdkUrl)
  if (pendingLoad) {
    return pendingLoad
  }

  const loadPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = sdkUrl
    script.async = true

    script.addEventListener(
      'load',
      () => {
        const sdk = window.ZumRailsSDK
        sdkLoadPromises.delete(sdkUrl)

        if (!sdk || typeof sdk.init !== 'function') {
          script.remove()
          reject(new Error('The secure payment SDK failed to initialize.'))
          return
        }

        resolve(sdk)
      },
      { once: true },
    )

    script.addEventListener(
      'error',
      () => {
        script.remove()
        sdkLoadPromises.delete(sdkUrl)
        reject(new Error('Unable to load the secure payment SDK.'))
      },
      { once: true },
    )

    document.head.append(script)
  })

  sdkLoadPromises.set(sdkUrl, loadPromise)
  return loadPromise
}
