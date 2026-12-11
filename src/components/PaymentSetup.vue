<script setup>
import { computed, ref } from 'vue'

const props = defineProps({
  account: {
    type: Object,
    required: true,
  },
  isMock: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits(['continue'])

const paymentType = ref('one-time')
const frequency = ref('biweekly')
const amount = ref('')
const startDate = ref('')
const showBalanceDetails = ref(false)
const submitted = ref(false)
const continueMessage = ref('')
const currentDate = ref(new Date())
const datePickerOpen = ref(false)
const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

const customerName = computed(() =>
  [props.account.pri_first, props.account.pri_middle, props.account.pri_last]
    .filter((part) => typeof part === 'string' && part.trim() !== '')
    .map((part) => part.trim())
    .join(' '),
)
const balance = computed(() => props.account.data_bal_total)
const minimumAmount = computed(() => (balance.value < 1000 ? 25 : 50))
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
const balanceDetails = [
  { field: 'data_bal_principal', label: 'Principal' },
  { field: 'data_bal_interest', label: 'Interest' },
  { field: 'data_bal_court', label: 'Court costs' },
  { field: 'data_bal_attorney', label: 'Attorney fees' },
  { field: 'data_bal_nsf', label: 'Insufficient funds charges' },
  { field: 'data_bal_fees', label: 'General fees' },
  { field: 'data_bal_other', label: 'Other charges' },
]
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

function formatMoney(value) {
  return `$${Number(value).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

function resetFeedback() {
  submitted.value = false
  continueMessage.value = ''
}

function refreshDateLimits() {
  currentDate.value = new Date()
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

function continueToPayment() {
  refreshDateLimits()
  submitted.value = true
  continueMessage.value = ''

  if (Object.keys(errors.value).length > 0) {
    return
  }

  const selection = {
    type: paymentType.value,
    amount: Number(amount.value),
  }

  if (paymentType.value === 'recurring') {
    selection.frequency = frequency.value
    selection.startDate = startDate.value
  }

  emit('continue', selection)
  continueMessage.value =
    'Your payment selection is ready. Payment processing will be connected in a later step.'
}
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
            <label for="payment-frequency">Frequency</label>
            <select id="payment-frequency" v-model="frequency" @change="resetFeedback">
              <option value="biweekly">Every two weeks</option>
              <option value="monthly">Monthly</option>
            </select>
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
                      :disabled="isUnavailableDate(day)"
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

      <button class="validate-button" type="submit">Continue</button>

      <p v-if="continueMessage" class="form-status success-status" role="status">
        {{ continueMessage }}
      </p>
    </form>
  </section>
</template>
