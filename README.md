# Digital Payment Page Frontend

A Vue 3 frontend for locally validating an account verification form.

## Requirements

- Node.js 20.19+ or 22.12+
- npm

## Setup

```powershell
npm install
npm run dev
```

## Validation and tests

The form validates user input locally. It does not send data to a backend, verify an account, or access a database.

```powershell
npm test
npm run build
```

The form requires an Account Number of up to 30 characters and at least one of Postal Code or Date of Birth. Postal Code accepts digits only. Date of Birth is selected from a calendar control that allows only dates on or before the current date minus 18 years. The supplied banner spans the page width; its black padding has been removed from the image so only the artwork is displayed.

The page also presents an English welcome message about secure payments through ZoomRails, identity authentication, and customer assistance. It appears beside the form on desktop and above it on narrower screens.
