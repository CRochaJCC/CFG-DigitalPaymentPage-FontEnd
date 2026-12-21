<template>
  <div class="page-shell">
    <div
      class="site-banner"
      role="img"
      aria-label="Canaccede Financial Group. We are here to help."
    ></div>

    <main class="main-content" :class="{ 'payment-main': verificationToken }">
      <div
        class="verification-layout"
        :class="{ 'payment-flow-layout': verificationToken }"
      >
        <section
          v-if="!verificationToken"
          class="customer-info"
          lang="en"
          aria-labelledby="welcome-title"
        >
          <h1 id="welcome-title">Welcome to the payment portal</h1>
          <p>
            Here you can make secure online payments through the Zum Rails platform. To continue, we
            need to authenticate your identity. If you need assistance, please contact our Customer
            Experience line.
          </p>
        </section>
        <AccountVerificationForm
          v-if="!verificationToken"
          @verified="handleVerified"
        />
        <section
          v-else-if="isLoadingAccountDetails"
          class="account-details-message payment-flow-message"
          role="status"
          aria-live="polite"
        >
          <h2>Loading your account details...</h2>
        </section>
        <section
          v-else-if="accountDetailsError"
          class="account-details-message payment-flow-message"
          aria-labelledby="account-details-error-title"
        >
          <h2 id="account-details-error-title">Unable to load account details</h2>
          <p role="alert">{{ accountDetailsError }}</p>
          <button class="validate-button" type="button" @click="loadAccountDetails">
            Try again
          </button>
        </section>
        <PaymentSetup
          v-else-if="accountDetails"
          :account="accountDetails"
          :verification-token="verificationToken"
          @logout="handleLogout"
        />
      </div>
    </main>

    <footer class="site-footer">
      <div class="footer-contact">
        <h2>Client Service Department:</h2>
        <div class="footer-contact-items">
          <p>Hours: 8am to 5pm EST (Mon-Fri)</p>
          <p>Toll-free at <a href="tel:18883162369">1-888-316-2369</a></p>
          <p>Email: <a href="mailto:client.services@canaccede.com">client.services@canaccede.com</a></p>
        </div>
      </div>
      <nav class="footer-links" aria-label="Legal">
        <a href="https://www.mycanaccede.com/myaccount-terms-of-use/" target="_blank" rel="noopener noreferrer">
          Terms Of Use
        </a>
        <a href="https://www.mycanaccede.com/privacy-policy/" target="_blank" rel="noopener noreferrer">
          Privacy Policy
        </a>
      </nav>
    </footer>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import AccountVerificationForm from './components/AccountVerificationForm.vue'
import PaymentSetup from './components/PaymentSetup.vue'
import { fetchAccountDetails } from './services/accountDetailsApi'

const verificationToken = ref('')
const accountDetails = ref(null)
const accountDetailsError = ref('')
const isLoadingAccountDetails = ref(false)

async function loadAccountDetails() {
  if (!verificationToken.value) {
    return
  }

  accountDetailsError.value = ''
  isLoadingAccountDetails.value = true

  try {
    const result = await fetchAccountDetails(verificationToken.value)
    accountDetails.value = result.account
  } catch (error) {
    if (!(error instanceof Error)) {
      throw error
    }

    accountDetailsError.value = error.message
  } finally {
    isLoadingAccountDetails.value = false
  }
}

async function handleVerified(token) {
  verificationToken.value = token
  await loadAccountDetails()
}

function handleLogout() {
  verificationToken.value = ''
  accountDetails.value = null
  accountDetailsError.value = ''
}
</script>
