<template>
  <div class="page-shell">
    <div class="site-banner">
        <img :src="bannerImage" alt="Canaccede Financial Group. We are here to help." />
    </div>
    <header class="site-header">
      <a class="brand" href="/" aria-label="Account Services home">
        <img :src="logoImage" alt="CanAccede International Management Ltd" />
      </a>
    </header>

    <main class="main-content">
      <AccountVerificationForm />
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
import bannerImage from './components/Banner.png'
import logoImage from './components/logo.png'
import AccountVerificationForm from './components/AccountVerificationForm.vue'
</script>
