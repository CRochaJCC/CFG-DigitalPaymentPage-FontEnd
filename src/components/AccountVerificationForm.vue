<script setup>
import { computed, reactive, ref } from 'vue'
import { validateAccountForm } from '../utils/accountFormValidation'
import { getAdultEligibilityCutoff, getEligibleBirthYears } from '../utils/dateOfBirth'
import { verifyAccount } from '../services/accountVerificationApi'

const emit = defineEmits(['verified'])

const form = reactive({
  accountNumber: '',
  postalCode: '',
  dateOfBirth: '',
})

const submitted = ref(false)
const errors = computed(() => (submitted.value ? validateAccountForm(form) : {}))
const currentDate = ref(new Date())
const apiError = ref('')
const verificationToken = ref('')
const isSubmitting = ref(false)
const datePickerOpen = ref(false)
const datePickerStep = ref('year')
const eligibilityCutoff = computed(() => getAdultEligibilityCutoff(currentDate.value))
const cutoffYear = computed(() => eligibilityCutoff.value.getFullYear())
const years = computed(() => getEligibleBirthYears(currentDate.value))
const selectedYear = ref(cutoffYear.value)
const selectedMonth = ref(eligibilityCutoff.value.getMonth())
const months = Array.from({ length: 12 }, (_, month) =>
  new Date(2000, month, 1).toLocaleString('en-US', { month: 'long' }),
)
const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const calendarDays = computed(() => {
  const firstWeekday = new Date(selectedYear.value, selectedMonth.value, 1).getDay()
  const daysInMonth = new Date(selectedYear.value, selectedMonth.value + 1, 0).getDate()

  return [
    ...Array(firstWeekday).fill(null),
    ...Array.from({ length: daysInMonth }, (_, index) => index + 1),
  ]
})

function clearVerificationState() {
  apiError.value = ''
  verificationToken.value = ''
}

function handleInput() {
  submitted.value = false
  clearVerificationState()
}

async function validate() {
  if (isSubmitting.value) {
    return
  }

  currentDate.value = new Date()
  submitted.value = true
  clearVerificationState()

  if (Object.keys(errors.value).length > 0) {
    return
  }

  isSubmitting.value = true

  try {
    const token = await verifyAccount(form)
    verificationToken.value = token
    emit('verified', token)
  } catch (error) {
    if (!(error instanceof Error)) {
      throw error
    }

    apiError.value = error.message
  } finally {
    isSubmitting.value = false
  }
}

function openDatePicker() {
  currentDate.value = new Date()

  const existingDate = form.dateOfBirth
    ? new Date(`${form.dateOfBirth}T00:00:00`)
    : null

  if (existingDate && existingDate <= eligibilityCutoff.value) {
    const [year, month] = form.dateOfBirth.split('-').map(Number)
    selectedYear.value = year
    selectedMonth.value = month - 1
  } else {
    selectedYear.value = cutoffYear.value
    selectedMonth.value = eligibilityCutoff.value.getMonth()
  }

  datePickerStep.value = 'year'
  datePickerOpen.value = true
}

function selectYear(year) {
  selectedYear.value = year
  datePickerStep.value = 'month'
}

function selectMonth(month) {
  selectedMonth.value = month
  datePickerStep.value = 'day'
}

function selectDay(day) {
  form.dateOfBirth = `${selectedYear.value}-${String(selectedMonth.value + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
  submitted.value = false
  clearVerificationState()
  datePickerOpen.value = false
}

function isUnavailableMonth(month) {
  return selectedYear.value === cutoffYear.value && month > eligibilityCutoff.value.getMonth()
}

function isUnavailableDate(day) {
  return new Date(selectedYear.value, selectedMonth.value, day) > eligibilityCutoff.value
}

function isSelectedDay(day) {
  return form.dateOfBirth ===
    `${selectedYear.value}-${String(selectedMonth.value + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

function formatDate(value) {
  const [year, month, day] = value.split('-').map(Number)
  return new Date(year, month - 1, day).toLocaleDateString('en-US', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })
}
</script>

<template>
  <section class="form-card" aria-labelledby="form-title">
    <div class="card-heading">
      <span class="eyebrow">CUSTOMER VERIFICATION</span>
      <h2 id="form-title">Verify your account</h2>
      <p>Enter your account number and one of the details below to continue.</p>
    </div>

    <form
      class="verification-form"
      novalidate
      :aria-busy="isSubmitting"
      @submit.prevent="validate"
    >
      <div class="field">
        <label for="account-number">
          Account Number
          <span class="required-indicator" aria-hidden="true">*</span>
          <span class="sr-only">(required)</span>
        </label>
        <input
          id="account-number"
          v-model="form.accountNumber"
          name="accountNumber"
          type="text"
          autocomplete="off"
          maxlength="30"
          required
          @input="handleInput"
          :aria-invalid="Boolean(errors.accountNumber)"
          :aria-describedby="errors.accountNumber ? 'account-number-error' : 'account-number-help'"
          placeholder="Enter your account number"
        />
        <p v-if="errors.accountNumber" id="account-number-error" class="field-error" role="alert">
          {{ errors.accountNumber }}
        </p>
        <p v-else id="account-number-help" class="field-help">Required · 30 characters maximum</p>
      </div>

      <div class="field-group">
        <div class="field-group-heading">
          <span class="group-title">Provide at least one</span>
          <span class="optional-label">Postal Code or Date of Birth</span>
        </div>

        <div class="alternative-fields">
          <div class="field">
            <label for="postal-code">Postal Code</label>
            <input
              id="postal-code"
              v-model="form.postalCode"
              name="postalCode"
              type="text"
              inputmode="text"
              autocomplete="postal-code"
              @input="handleInput"
              :aria-invalid="Boolean(errors.postalCode || errors.identityDetails)"
              :aria-describedby="
                errors.postalCode
                  ? 'postal-code-error'
                  : errors.identityDetails
                    ? 'identity-details-error'
                    : 'postal-code-help'
              "
              placeholder="Enter postal code"
            />
            <p v-if="errors.postalCode" id="postal-code-error" class="field-error" role="alert">
              {{ errors.postalCode }}
            </p>
            <p v-else id="postal-code-help" class="field-help">Letters and numbers only</p>
          </div>

          <div class="field">
            <label id="date-of-birth-label">Date of Birth</label>
            <div class="date-picker-field" @keydown.esc="datePickerOpen = false">
              <button
              id="date-of-birth"
              class="date-selection-trigger"
              type="button"
              aria-haspopup="dialog"
              aria-controls="date-of-birth-picker"
              aria-labelledby="date-of-birth-label"
              :aria-expanded="datePickerOpen"
              :aria-invalid="Boolean(errors.dateOfBirth || errors.identityDetails)"
              :aria-describedby="
                errors.dateOfBirth
                  ? 'date-of-birth-error'
                  : errors.identityDetails
                    ? 'identity-details-error'
                    : 'date-of-birth-help'
              "
              @click="openDatePicker"
              >
              <span>{{ form.dateOfBirth ? formatDate(form.dateOfBirth) : 'Select date of birth' }}</span>
              <svg viewBox="0 0 20 20" aria-hidden="true">
                <path d="M6 2.5v3m8-3v3M3.5 7h13m-12-3h10a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1h-10a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1Z" />
              </svg>
              </button>
              <div
              v-if="datePickerOpen"
              id="date-of-birth-picker"
              class="date-picker-panel"
              role="dialog"
              aria-label="Select date of birth"
              >
              <div class="date-picker-heading">
                <button
                  v-if="datePickerStep !== 'year'"
                  class="date-picker-back"
                  type="button"
                  @click="datePickerStep = datePickerStep === 'day' ? 'month' : 'year'"
                >
                  Back
                </button>
                <h2>
                  {{
                    datePickerStep === 'year'
                      ? 'Select a year'
                      : datePickerStep === 'month'
                        ? 'Select a month'
                        : `${months[selectedMonth]} ${selectedYear}`
                  }}
                </h2>
                <button
                  class="date-picker-close"
                  type="button"
                  aria-label="Close date picker"
                  @click="datePickerOpen = false"
                >
                  ×
                </button>
              </div>

              <div v-if="datePickerStep === 'year'" class="date-picker-years">
                <button
                  v-for="year in years"
                  :key="year"
                  type="button"
                  :aria-label="`Choose year ${year}`"
                  @click="selectYear(year)"
                >
                  {{ year }}
                </button>
              </div>

              <div v-else-if="datePickerStep === 'month'" class="date-picker-months">
                <button
                  v-for="(month, index) in months"
                  :key="month"
                  type="button"
                  :aria-label="`Choose ${month}`"
                  :disabled="isUnavailableMonth(index)"
                  @click="selectMonth(index)"
                >
                  {{ month }}
                </button>
              </div>

              <div v-else class="date-picker-calendar">
                <div class="date-picker-weekdays" aria-hidden="true">
                  <span v-for="weekday in weekdays" :key="weekday">{{ weekday }}</span>
                </div>
                <div class="date-picker-days">
                  <span v-for="(day, index) in calendarDays" :key="index">
                    <button
                      v-if="day !== null"
                      type="button"
                      :aria-label="`Choose ${months[selectedMonth]} ${day}, ${selectedYear}`"
                      :aria-pressed="isSelectedDay(day)"
                      :disabled="isUnavailableDate(day)"
                      @click="selectDay(day)"
                    >
                      {{ day }}
                    </button>
                  </span>
                </div>
              </div>
              </div>
            </div>
            <p v-if="errors.dateOfBirth" id="date-of-birth-error" class="field-error" role="alert">
              {{ errors.dateOfBirth }}
            </p>
            <p v-else id="date-of-birth-help" class="field-help">
              Select a date. Only dates for adults are available.
            </p>
          </div>
        </div>

        <p
          v-if="errors.identityDetails"
          id="identity-details-error"
          class="field-error group-error"
          role="alert"
        >
          {{ errors.identityDetails }}
        </p>
      </div>

      <button class="validate-button" type="submit" :disabled="isSubmitting">
        {{ isSubmitting ? 'Verifying...' : 'Validate' }}
        <svg viewBox="0 0 20 20" aria-hidden="true">
          <path d="M4 10h11m-5-5 5 5-5 5" />
        </svg>
      </button>

      <p v-if="apiError" id="verification-error" class="form-status error-status" role="alert">
        {{ apiError }}
      </p>
      <p v-else-if="verificationToken" class="form-status success-status" role="status">
        Your account has been verified.
      </p>
    </form>

    <div class="privacy-note">
      <svg viewBox="0 0 20 20" aria-hidden="true">
        <path d="M10 2.5 3.5 5v4.1c0 4 2.7 6.8 6.5 8.4 3.8-1.6 6.5-4.4 6.5-8.4V5L10 2.5Z" />
        <path d="m7.5 9.8 1.7 1.7 3.5-3.7" />
      </svg>
      <p>Your information is used to verify your identity.</p>
    </div>
  </section>
</template>
