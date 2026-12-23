<script setup>
import { computed, onBeforeUnmount, ref } from 'vue'
import {
  completePaymentCheckout,
  createPaymentCheckout,
  loadZumRailsSdk,
} from '../services/paymentCheckoutApi'

const props = defineProps({
  account: {
    type: Object,
    required: true,
  },
  verificationToken: {
    type: String,
    required: true,
  },
})

const PAYMENT_FAILURE_MESSAGE =
  'Your payment could not be completed. Please contact 1-888-316-2369 for assistance.'

const emit = defineEmits(['continue', 'logout'])

const paymentType = ref('one-time')
const amount = ref('')
const submitted = ref(false)
const continueMessage = ref('')
const checkoutError = ref('')
const checkoutStatus = ref('idle')
const checkoutExpiresAt = ref(null)
const secondsUntilExpiry = ref(0)
const currentDate = ref(getTorontoTodayAsLocalDate())
const startDate = ref(formatDateInput(currentDate.value))
const calendarViewDate = ref(
  new Date(currentDate.value.getFullYear(), currentDate.value.getMonth(), 1),
)
const datePickerOpen = ref(false)
const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
let checkoutFlowId = 0
let expiryTimer = null

const isCheckoutBusy = computed(() =>
  ['requesting', 'loading-sdk', 'ready', 'completing'].includes(checkoutStatus.value),
)
const isCheckoutLocked = computed(
  () => isCheckoutBusy.value || checkoutStatus.value === 'success',
)
const continueButtonLabel = computed(() => {
  if (checkoutStatus.value === 'requesting') {
    return 'Preparing secure checkout…'
  }

  if (checkoutStatus.value === 'loading-sdk') {
    return 'Loading secure checkout…'
  }

  if (checkoutStatus.value === 'completing') {
    return 'Confirming payment…'
  }

  if (checkoutStatus.value === 'ready') {
    return 'Secure checkout open'
  }

  if (checkoutStatus.value === 'success') {
    return 'Payment submitted'
  }

  return 'Continue'
})

const balance = computed(() => props.account.data_bal_total)
const today = computed(() => formatDateInput(currentDate.value))
const lastAvailableDate = computed(() => {
  const lastDate = new Date(
    currentDate.value.getFullYear(),
    currentDate.value.getMonth(),
    currentDate.value.getDate() + 30,
  )

  return formatDateInput(lastDate)
})
const calendarMonth = computed(() =>
  calendarViewDate.value.toLocaleString('en-US', { month: 'long' }),
)
const calendarMonthKey = computed(() => formatDateInput(calendarViewDate.value).slice(0, 7))
const calendarMonthLabel = computed(
  () => `${calendarMonth.value} ${calendarViewDate.value.getFullYear()}`,
)
const canNavigateToPreviousMonth = computed(() => calendarMonthKey.value > today.value.slice(0, 7))
const canNavigateToNextMonth = computed(
  () => calendarMonthKey.value < lastAvailableDate.value.slice(0, 7),
)
const calendarDays = computed(() => {
  const year = calendarViewDate.value.getFullYear()
  const month = calendarViewDate.value.getMonth()
  const firstWeekday = new Date(year, month, 1).getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()

  return [
    ...Array(firstWeekday).fill(null),
    ...Array.from({ length: daysInMonth }, (_, index) => index + 1),
  ]
})
const errors = computed(() => {
  if (!submitted.value) {
    return {}
  }

  const result = {}
  const enteredAmount = String(amount.value).trim()

  if (balance.value <= 0) {
    result.amount = 'There is no outstanding balance to pay.'
  } else if (
    !/^\d+(?:\.\d{1,2})?$/.test(enteredAmount) ||
    !Number.isFinite(Number(enteredAmount)) ||
    Number(enteredAmount) <= 0
  ) {
    result.amount = 'Enter a positive amount with no more than two decimal places.'
  }

  if (paymentType.value === 'recurring') {
    if (!startDate.value) {
      result.startDate = 'Select a date for the first payment.'
    } else if (startDate.value < today.value || startDate.value > lastAvailableDate.value) {
      result.startDate = 'Choose a date within the next 30 calendar days.'
    }
  }

  return result
})

function formatDateInput(date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

function getTorontoTodayAsLocalDate() {
  const dateParts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Toronto',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date())
  const part = (type) => dateParts.find((datePart) => datePart.type === type)?.value

  return new Date(Number(part('year')), Number(part('month')) - 1, Number(part('day')))
}

function formatMoney(value) {
  return `$${Number(value).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

function resetFeedback() {
  submitted.value = false
  continueMessage.value = ''

  if (!isCheckoutBusy.value && checkoutStatus.value !== 'success') {
    checkoutError.value = ''
    if (checkoutStatus.value === 'error' || checkoutStatus.value === 'closed') {
      checkoutStatus.value = 'idle'
    }
  }
}

function refreshDateLimits() {
  currentDate.value = getTorontoTodayAsLocalDate()
  calendarViewDate.value = new Date(
    currentDate.value.getFullYear(),
    currentDate.value.getMonth(),
    1,
  )
}

function handlePaymentTypeChange() {
  datePickerOpen.value = false
  resetFeedback()
}

function openDatePicker() {
  refreshDateLimits()
  datePickerOpen.value = true
}

function isUnavailableDate(day) {
  const date = formatDateInput(
    new Date(calendarViewDate.value.getFullYear(), calendarViewDate.value.getMonth(), day),
  )

  return date < today.value || date > lastAvailableDate.value
}

function isSelectedDay(day) {
  return (
    startDate.value ===
    formatDateInput(
      new Date(calendarViewDate.value.getFullYear(), calendarViewDate.value.getMonth(), day),
    )
  )
}

function changeCalendarMonth(offset) {
  calendarViewDate.value = new Date(
    calendarViewDate.value.getFullYear(),
    calendarViewDate.value.getMonth() + offset,
    1,
  )
}

function selectStartDate(day) {
  if (isUnavailableDate(day)) {
    return
  }

  startDate.value = formatDateInput(
    new Date(calendarViewDate.value.getFullYear(), calendarViewDate.value.getMonth(), day),
  )
  resetFeedback()
  datePickerOpen.value = false
}

function formatSelectedDate(value) {
  if (!value) {
    return 'Select a date'
  }

  const [year, month, day] = value.split('-').map(Number)

  return new Date(year, month - 1, day).toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  })
}

function clearExpiryTimer() {
  if (expiryTimer !== null) {
    window.clearInterval(expiryTimer)
    expiryTimer = null
  }
}

function finishCheckout(flowId, state, message) {
  if (flowId !== checkoutFlowId) {
    return
  }

  clearExpiryTimer()
  checkoutFlowId += 1
  checkoutStatus.value = state
  checkoutError.value = state === 'error' ? message : ''
  continueMessage.value = state === 'success' || state === 'closed' ? message : ''
}

function updateExpiryCountdown(flowId) {
  if (flowId !== checkoutFlowId || checkoutExpiresAt.value === null) {
    return
  }

  secondsUntilExpiry.value = Math.max(
    0,
    Math.ceil((checkoutExpiresAt.value - Date.now()) / 1000),
  )

  if (secondsUntilExpiry.value === 0) {
    finishCheckout(
      flowId,
      'error',
      'Your secure checkout session expired. Select Continue to request a new one.',
    )
  }
}

function checkoutFailureMessage(error) {
  if (
    error instanceof Error &&
    (error.message.includes('amount') ||
      error.message.includes('payment date') ||
      error.message.includes('payment_date') ||
      error.message.includes('expired') ||
      error.message.includes('Unable to reach'))
  ) {
    return error.message
  }

  return PAYMENT_FAILURE_MESSAGE
}

async function handleSdkSuccess(flowId, paymentAttemptId, data) {
  if (flowId !== checkoutFlowId || checkoutStatus.value !== 'ready') {
    return
  }

  if (typeof data?.userId !== 'string' || data.userId.trim() === '') {
    finishCheckout(
      flowId,
      'error',
      'Secure checkout did not return a user identifier. Please try again or contact 1-888-316-2369.',
    )
    return
  }

  checkoutStatus.value = 'completing'
  try {
    await completePaymentCheckout(
      props.verificationToken,
      paymentAttemptId,
      data.userId,
    )

    finishCheckout(
      flowId,
      'success',
      'Your payment was submitted successfully. Please allow time for your payment to be processed.',
    )
  } catch {
    finishCheckout(flowId, 'error', PAYMENT_FAILURE_MESSAGE)
  }
}

async function continueToPayment() {
  refreshDateLimits()
  datePickerOpen.value = false
  submitted.value = true
  continueMessage.value = ''
  checkoutError.value = ''

  if (isCheckoutLocked.value || Object.keys(errors.value).length > 0) {
    return
  }

  if (typeof props.verificationToken !== 'string' || props.verificationToken.trim() === '') {
    checkoutStatus.value = 'error'
    checkoutError.value = 'Your verification session has expired. Please verify your account again.'
    return
  }

  const paymentDate = paymentType.value === 'recurring' ? startDate.value : today.value
  const isRecurring = paymentType.value === 'recurring'
  const selection = {
    type: paymentType.value,
    amount: Number(amount.value),
    paymentDate,
  }

  if (isRecurring) {
    selection.startDate = startDate.value
  }

  emit('continue', selection)
  const flowId = ++checkoutFlowId
  checkoutStatus.value = 'requesting'

  try {
    const checkout = await createPaymentCheckout(
      props.verificationToken,
      amount.value,
      paymentDate,
      isRecurring,
    )

    if (flowId !== checkoutFlowId) {
      return
    }

    checkoutExpiresAt.value = Date.parse(checkout.expires_at)
    checkoutStatus.value = 'loading-sdk'
    updateExpiryCountdown(flowId)
    expiryTimer = window.setInterval(() => updateExpiryCountdown(flowId), 1000)

    const sdk = await loadZumRailsSdk(checkout.sdk_url)
    if (flowId !== checkoutFlowId) {
      return
    }

    sdk.init({
      token: checkout.connect_token,
      onLoad: () => {
        if (flowId === checkoutFlowId && checkoutStatus.value === 'loading-sdk') {
          checkoutStatus.value = 'ready'
        }
      },
      onSuccess: (data) => handleSdkSuccess(flowId, checkout.payment_attempt_id, data),
      onError: () =>
        finishCheckout(
          flowId,
          'error',
          'Secure checkout could not be completed. Please try again or contact 1-888-316-2369.',
        ),
      onButtonClose: () =>
        finishCheckout(flowId, 'closed', 'Secure checkout was closed before completion.'),
    })
  } catch (error) {
    finishCheckout(flowId, 'error', checkoutFailureMessage(error))
  }
}

onBeforeUnmount(() => {
  checkoutFlowId += 1
  clearExpiryTimer()
})
</script>

<template>
  <section
    v-if="checkoutStatus === 'success'"
    class="payment-success"
    role="status"
    aria-live="polite"
    aria-labelledby="payment-success-title"
  >
    <svg
      class="payment-success-image"
      viewBox="0 0 96 96"
      role="img"
      aria-labelledby="payment-success-image-title"
    >
      <title id="payment-success-image-title">Payment successful</title>
      <circle cx="48" cy="48" r="44" fill="#eaf7ef" />
      <path
        d="m28 49 13 13 28-29"
        fill="none"
        stroke="#247548"
        stroke-linecap="round"
        stroke-linejoin="round"
        stroke-width="7"
      />
    </svg>
    <span class="eyebrow">PAYMENT SCHEDULED</span>
    <h2 id="payment-success-title">Your payment was scheduled successfully</h2>
    <p class="payment-success-copy">
      Your payment of <strong>{{ formatMoney(amount) }}</strong> has been scheduled.
      Please allow time for it to be processed.
    </p>
    <button class="validate-button payment-success-exit" type="button" @click="emit('logout')">
      Exit
    </button>
  </section>

  <section v-else class="payment-setup" aria-labelledby="payment-title">
    <div class="card-heading account-summary-header">
      <div>
        <span class="eyebrow">ACCOUNT SUMMARY</span>
        <h2 id="payment-title">Account summary</h2>
      </div>
      <button class="validate-button account-summary-exit" type="button" @click="emit('logout')">
        Exit
      </button>
    </div>

    <section class="debt-summary" aria-label="Total balance">
      <div>
        <p class="summary-label">Total balance</p>
        <strong class="summary-amount">{{ formatMoney(balance) }}</strong>
      </div>
    </section>

    <form class="verification-form payment-form" novalidate @submit.prevent="continueToPayment">
      <section class="payment-fields" aria-labelledby="payment-title">
        <h3>Total to pay</h3>

        <fieldset class="payment-type-options">
          <legend>Payment type</legend>
          <label class="payment-type-option">
            <input
              v-model="paymentType"
              :disabled="isCheckoutLocked"
              type="radio"
              name="payment-type"
              value="one-time"
              @change="handlePaymentTypeChange"
            />
            <span>One-time</span>
          </label>
          <label class="payment-type-option">
            <input
              v-model="paymentType"
              :disabled="isCheckoutLocked"
              type="radio"
              name="payment-type"
              value="recurring"
              @change="handlePaymentTypeChange"
            />
            <span>Recurring</span>
          </label>
        </fieldset>

        <div v-if="paymentType === 'recurring'" class="recurring-fields">
          <div class="field">
            <p class="field-help">
              The recurring payment interval is managed by Zūm Rails.
            </p>
          </div>
          <div class="field">
            <label for="payment-start-date">First payment date</label>
            <div class="date-picker-field" @keydown.esc="datePickerOpen = false">
              <button
                id="payment-start-date"
                class="date-selection-trigger"
                type="button"
                aria-haspopup="dialog"
                aria-controls="payment-date-picker"
                :aria-expanded="datePickerOpen"
                :aria-invalid="Boolean(errors.startDate)"
                aria-describedby="payment-date-help"
                :disabled="isCheckoutLocked"
                @click="openDatePicker"
              >
                <span>{{ formatSelectedDate(startDate) }}</span>
                <svg viewBox="0 0 20 20" aria-hidden="true">
                  <path d="M6 2.5v3m8-3v3M3.5 7h13m-12-3h10a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1h-10a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1Z" />
                </svg>
              </button>
              <div
                v-if="datePickerOpen"
                id="payment-date-picker"
                class="date-picker-panel"
                role="dialog"
                aria-label="Select first payment date"
              >
                <div class="date-picker-heading">
                  <div class="date-picker-month-navigation">
                    <button
                      class="date-picker-back"
                      type="button"
                      aria-label="Previous month"
                      :disabled="isCheckoutLocked || !canNavigateToPreviousMonth"
                      @click="changeCalendarMonth(-1)"
                    >
                      ‹
                    </button>
                    <h2>{{ calendarMonthLabel }}</h2>
                    <button
                      class="date-picker-back"
                      type="button"
                      aria-label="Next month"
                      :disabled="isCheckoutLocked || !canNavigateToNextMonth"
                      @click="changeCalendarMonth(1)"
                    >
                      ›
                    </button>
                  </div>
                  <button
                    class="date-picker-close"
                    type="button"
                    :disabled="isCheckoutLocked"
                    aria-label="Close date picker"
                    @click="datePickerOpen = false"
                  >
                    ×
                  </button>
                </div>
                <div class="date-picker-weekdays" aria-hidden="true">
                  <span v-for="weekday in weekdays" :key="weekday">{{ weekday }}</span>
                </div>
                <div class="date-picker-days">
                  <span v-for="(day, index) in calendarDays" :key="index">
                    <button
                      v-if="day !== null"
                      type="button"
                      :aria-label="`Choose ${calendarMonth} ${day}, ${calendarViewDate.getFullYear()}`"
                      :aria-pressed="isSelectedDay(day)"
                      :disabled="isCheckoutLocked || isUnavailableDate(day)"
                      @click="selectStartDate(day)"
                    >
                      {{ day }}
                    </button>
                  </span>
                </div>
              </div>
            </div>
            <p id="payment-date-help" class="field-help">
              Choose a date within the next 30 calendar days.
            </p>
            <p v-if="errors.startDate" class="field-error" role="alert">
              {{ errors.startDate }}
            </p>
          </div>
        </div>

        <div class="field payment-amount-field">
          <label for="payment-amount">Payment amount</label>
          <div class="amount-input">
            <span aria-hidden="true">$</span>
            <input
              id="payment-amount"
              v-model="amount"
              :disabled="isCheckoutLocked"
              type="number"
              inputmode="decimal"
              min="0.01"
              step="0.01"
              :aria-invalid="Boolean(errors.amount)"
              aria-describedby="payment-amount-help"
              @input="resetFeedback"
            />
          </div>
          <p id="payment-amount-help" class="field-help">
            {{
              paymentType === 'recurring'
                ? 'Recurring amounts and billing intervals follow the configured Zūm Rails plan.'
                : 'Enter any positive amount, whether it is less than or greater than your total balance.'
            }}
          </p>
          <p v-if="errors.amount" class="field-error" role="alert">{{ errors.amount }}</p>
        </div>
      </section>

      <button class="validate-button" type="submit" :disabled="isCheckoutLocked">
        {{ continueButtonLabel }}
      </button>

      <p v-if="continueMessage" class="form-status" role="status">
        {{ continueMessage }}
      </p>
      <p v-if="checkoutStatus === 'ready'" class="field-help" role="status">
        Complete the steps in the secure Zūm Rails window. This session expires in
        {{ Math.ceil(secondsUntilExpiry / 60) }} minute(s).
      </p>
      <p v-if="checkoutError" class="field-error" role="alert">{{ checkoutError }}</p>
    </form>
  </section>
</template>
