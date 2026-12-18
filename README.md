# Digital Payment Page Frontend

A Vue 3 frontend for verifying account details through the Laravel API.

## Requirements

- Node.js 20.19+ or 22.12+
- npm

## Setup

```powershell
npm install
npm run dev
```

Run the API separately from `CFG-Distressed-DigitalPaymentPage`:

```powershell
php artisan serve --port=8010
```

During development, Vite proxies `/api` requests to
`http://127.0.0.1:8010`. The verification form sends a JSON `POST` to
`/api/v1/auth/verify-account` with `account_number`, `postal_code`, and
`date_of_birth`. After verification, the token is kept in memory and sent as
`{"token":"..."}` to the flat account-details endpoint configured by
`VITE_ACCOUNT_DETAILS_ENDPOINT`. Until that route is defined, development uses
clearly labeled sample account data; production requires a configured endpoint.
When available, configure the local route in `.env.local`, for example:
`VITE_ACCOUNT_DETAILS_ENDPOINT=/api/v1/<defined-route>`.
When the API blocks further attempts with HTTP 429, the form displays a
customer-service message in Spanish.

The account screen shows the customer's name, total balance, and an expandable
balance breakdown. It supports one-time or recurring payments and enforces the
minimum and current-balance limits. One-time payments use today's date without
displaying a date field. Recurring payments show a date selector preselected to
today; the debtor can choose a later day within the current month and 30-day
limit. The recurrence interval is configured in Zūm Rails.

Continue sends the payment selection and in-memory verification JWT to
`POST /api/v1/account/payment-checkout`, loads the environment-approved Zūm
Rails SDK URL returned by the API, and completes the attempt with the SDK's
`userId` through `POST /api/v1/account/payment-checkout/complete`. Today's
one-time payment is initiated immediately; future one-time dates, if submitted
to the API, use Zūm Rails' scheduled-start-date field. No token is persisted.

## Validation and tests

The form validates user input locally before sending it to the API. Account
Number is required, and at least one of Postal Code or Date of Birth must be
provided.

```powershell
npm test
npm run build
```

The form requires an Account Number of up to 30 characters and at least one of Postal Code or Date of Birth. Postal Code accepts letters and numbers only. Date of Birth is selected from a calendar control that allows only dates on or before the current date minus 18 years. The supplied banner spans the page width; its black padding has been removed from the image so only the artwork is displayed.

The page also presents an English welcome message about secure payments through ZoomRails, identity authentication, and customer assistance. It appears beside the form on desktop and above it on narrower screens.
