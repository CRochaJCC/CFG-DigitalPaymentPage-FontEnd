<template>
  <div class="page-shell">
    <div
      class="site-banner"
      role="img"
      aria-label="Canaccede Financial Group. We are here to help."
    ></div>

    <main class="main-content">
      <div class="verification-layout">
        <section class="customer-info" lang="en" aria-labelledby="welcome-title">
          <h1 id="welcome-title">Welcome to the payment portal</h1>
          <p>
            Here you can make secure online payments through the ZoomRails platform. To continue, we
            need to authenticate your identity. If you need assistance, please contact our Customer
            Experience line.
          </p>
        </section>
        <AccountVerificationForm />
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
import AccountVerificationForm from './components/AccountVerificationForm.vue'
</script>
