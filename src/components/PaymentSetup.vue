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
  isMock: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits(['continue'])

const paymentType = ref('one-time')
const amount = ref('')
const showBalanceDetails = ref(false)
const submitted = ref(false)
const continueMessage = ref('')
const checkoutError = ref('')
const checkoutStatus = ref('idle')
const checkoutExpiresAt = ref(null)
const secondsUntilExpiry = ref(0)
const currentDate = ref(getTorontoTodayAsLocalDate())
const startDate = ref(formatDateInput(currentDate.value))
const datePickerOpen = ref(false)
const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
let checkoutFlowId = 0
let expiryTimer = null

const customerName = computed(() =>
  [props.account.pri_first, props.account.pri_middle, props.account.pri_last]
    .filter((part) => typeof part === 'string' && part.trim() !== '')
    .map((part) => part.trim())
    .join(' '),
)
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
const minimumAmount = computed(() => (balance.value < 1000 ? 25 : 50))
const balanceDetails = [
  { field: 'data_bal_principal', label: 'Principal' },
  { field: 'data_bal_interest', label: 'Interest' },
  { field: 'data_bal_court', label: 'Court costs' },
  { field: 'data_bal_attorney', label: 'Attorney fees' },
  { field: 'data_bal_nsf', label: 'Insufficient funds charges' },
  { field: 'data_bal_fees', label: 'General fees' },
  { field: 'data_bal_other', label: 'Other charges' },
]
const today = computed(() => formatDateInput(currentDate.value))
const lastAvailableDate = computed(() => {
  const lastDayOfMonth = new Date(
    currentDate.value.getFullYear(),
    currentDate.value.getMonth() + 1,
    0,
  )
  const lastDateWithinThirtyDays = new Date(
    currentDate.value.getFullYear(),
    currentDate.value.getMonth(),
    currentDate.value.getDate() + 30,
  )

  return formatDateInput(
    lastDayOfMonth < lastDateWithinThirtyDays ? lastDayOfMonth : lastDateWithinThirtyDays,
  )
})
const calendarMonth = computed(() =>
  currentDate.value.toLocaleString('en-US', { month: 'long' }),
)
const calendarMonthLabel = computed(
  () => `${calendarMonth.value} ${currentDate.value.getFullYear()}`,
)
const calendarDays = computed(() => {
  const year = currentDate.value.getFullYear()
  const month = currentDate.value.getMonth()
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
  const enteredAmount = String(amount.value)

  if (balance.value <= 0) {
    result.amount = 'There is no outstanding balance to pay.'
  } else if (enteredAmount.trim() === '' || !Number.isFinite(Number(enteredAmount))) {
    result.amount = 'Enter a valid payment amount.'
  } else if (Number(amount.value) < minimumAmount.value) {
    result.amount = `The minimum payment is ${formatMoney(minimumAmount.value)}.`
  } else if (Number(amount.value) > balance.value) {
    result.amount = 'The payment cannot exceed the total balance.'
  }

  if (paymentType.value === 'recurring') {
    if (!startDate.value) {
      result.startDate = 'Select a day for the first payment.'
    } else if (startDate.value < today.value || startDate.value > lastAvailableDate.value) {
      result.startDate = 'Choose an available day in the current month.'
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
    new Date(currentDate.value.getFullYear(), currentDate.value.getMonth(), day),
  )

  return date < today.value || date > lastAvailableDate.value
}

function isSelectedDay(day) {
  return (
    startDate.value ===
    formatDateInput(
      new Date(currentDate.value.getFullYear(), currentDate.value.getMonth(), day),
    )
  )
}

function selectStartDate(day) {
  if (isUnavailableDate(day)) {
    return
  }

  startDate.value = formatDateInput(
    new Date(currentDate.value.getFullYear(), currentDate.value.getMonth(), day),
  )
  resetFeedback()
  datePickerOpen.value = false
}

function formatSelectedDay(value) {
  return value ? `Day ${Number(value.split('-')[2])}` : 'Select a day'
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

  return 'Your payment could not be completed. Please contact 1-888-316-2369 for assistance.'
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
  } catch (error) {
    finishCheckout(flowId, 'error', checkoutFailureMessage(error))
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
  <section class="payment-setup" aria-labelledby="payment-title">
    <div class="card-heading">
      <span class="eyebrow">ACCOUNT SUMMARY</span>
      <h2 id="payment-title">Welcome, {{ customerName }}</h2>
      <p>Review your balance and choose a payment option.</p>
    </div>

    <p v-if="isMock" class="demo-notice" role="note">
      Demonstration account data is shown until the account details endpoint is configured.
    </p>

    <section
      class="debt-summary"
      :class="{ 'details-expanded': showBalanceDetails }"
      aria-label="Total debt"
    >
      <div>
        <p class="summary-label">Total debt</p>
        <strong class="summary-amount">{{ formatMoney(balance) }}</strong>
      </div>
      <button
        :disabled="isCheckoutLocked"
        class="info-button"
        type="button"
        aria-controls="balance-details"
        :aria-expanded="showBalanceDetails"
        @click="showBalanceDetails = !showBalanceDetails"
      >
        {{ showBalanceDetails ? 'Hide details' : 'ⓘ Balance details' }}
      </button>
    </section>

    <div
      v-if="showBalanceDetails"
      id="balance-details"
      class="balance-breakdown"
      role="region"
      aria-label="Balance details"
    >
      <div v-for="item in balanceDetails" :key="item.field" class="balance-row">
        <span>{{ item.label }}</span>
        <span>{{ formatMoney(account[item.field]) }}</span>
      </div>
    </div>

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
                <span>{{ formatSelectedDay(startDate) }}</span>
                <svg viewBox="0 0 20 20" aria-hidden="true">
                  <path d="M6 2.5v3m8-3v3M3.5 7h13m-12-3h10a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1h-10a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1Z" />
                </svg>
              </button>
              <div
                v-if="datePickerOpen"
                id="payment-date-picker"
                class="date-picker-panel"
                role="dialog"
                aria-label="Select first payment day"
              >
                <div class="date-picker-heading">
                  <h2>{{ calendarMonthLabel }}</h2>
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
                      :aria-label="`Choose ${calendarMonth} ${day}, ${currentDate.getFullYear()}`"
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
              Choose a day in the current month.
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
              :min="minimumAmount"
              :max="balance"
              step="0.01"
              :aria-invalid="Boolean(errors.amount)"
              aria-describedby="minimum-payment-help"
              @input="resetFeedback"
            />
          </div>
          <p id="minimum-payment-help" class="field-help">
            Minimum payment: {{ formatMoney(minimumAmount) }}. Payment cannot exceed your total
            balance.
          </p>
          <p v-if="errors.amount" class="field-error" role="alert">{{ errors.amount }}</p>
        </div>

        <p class="minimum-payment-contact">
          To pay less than the minimum, please call
          <a href="tel:18883162369">1-888-316-2369</a>.
        </p>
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
