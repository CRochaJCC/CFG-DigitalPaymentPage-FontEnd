# Feature Specification: Account Verification Form

**Feature Branch**: `001-account-verification`  
**Created**: 2026-11-27  
**Status**: Draft  
**Input**: User description: "Create a responsive Vue.js frontend where a customer enters an account number and at least one of Postal Code or an adult Date of Birth, validates the information locally, and sees the supplied banner above the form."

## User Scenarios & Testing

### User Story 1 - Enter account details (Priority: P1)

As a customer, I want to enter my account number and one additional identifying detail so that I can validate that my form is complete.

**Why this priority**: These fields are the core information required by the requested form.

**Independent Test**: Open the page, enter a valid account number and either a postal code or date of birth, and validate the form.

#### Acceptance Scenarios

1. **Given** the customer opens the form, **When** the form is displayed, **Then** it shows English-labeled fields for "Account Number", "Postal Code", and "Date of Birth", plus a "Validate" button.
2. **Given** the customer leaves Account Number empty, **When** they select "Validate", **Then** the form reports that Account Number is required and does not report successful validation.
3. **Given** the customer enters an Account Number of 30 characters, **When** they select "Validate" and provide a valid Postal Code or Date of Birth, **Then** the account number passes its length validation.
4. **Given** the customer enters an Account Number longer than 30 characters, **When** they edit the field, **Then** the field does not accept more than 30 characters.
5. **Given** the customer enters a Postal Code containing non-alphanumeric characters, **When** they select "Validate", **Then** the form reports that Postal Code may contain letters and numbers only.
6. **Given** the customer enters neither Postal Code nor Date of Birth, **When** they select "Validate", **Then** the form reports that at least one of the two fields is required.
7. **Given** the customer enters a valid Account Number and a valid Postal Code, **And** leaves Date of Birth empty, **When** they select "Validate", **Then** the form passes local validation.
8. **Given** the customer enters a valid Account Number and selects a Date of Birth, **And** leaves Postal Code empty, **When** they select "Validate", **Then** the form passes local validation.
9. **Given** the customer enters both a valid Postal Code and Date of Birth, **When** they select "Validate", **Then** the form passes local validation.

### User Story 2 - Select an adult date of birth (Priority: P2)

As a customer, I want to select an eligible adult Date of Birth from a calendar control so that I can enter my date without typing it manually.

**Why this priority**: Date of Birth is one of the two alternative identifying details, and the form is intended to accept adult dates only.

**Independent Test**: Open the date control, verify that years and dates after the adult eligibility cutoff cannot be selected, select an eligible date, and verify that it satisfies the form's alternative-field requirement.

#### Acceptance Scenarios

1. **Given** the customer opens Date of Birth, **When** the year selection is displayed, **Then** it contains no year later than the year of the date 18 years before today.
2. **Given** the customer selects the cutoff year, **When** the available months and days are displayed, **Then** dates later than the date 18 years before today are disabled or unavailable.
3. **Given** the customer selects the exact date 18 years before today, **When** they select "Validate" with a valid Account Number, **Then** the date is accepted as meeting the adult age requirement.
4. **Given** a date is one day later than the date 18 years before today, **When** the customer views that date in the picker, **Then** the date is disabled or unavailable.
5. **Given** the customer selects an eligible Date of Birth, **When** they select "Validate" with a valid Account Number and no Postal Code, **Then** Date of Birth counts as the provided alternative.
6. **Given** the current date changes, **When** the customer opens the date picker, **Then** its adult eligibility cutoff is recalculated from the current date without a hard-coded year.

### User Story 3 - Use the form on any screen size (Priority: P1)

As a customer, I want the verification page to adapt to my screen so that I can read and complete the form on a phone, tablet, or desktop.

**Why this priority**: Customers need access to the complete verification flow regardless of device or viewport size.

**Independent Test**: Open the page at mobile, tablet, and desktop viewport sizes; verify the layout remains readable and all form controls and validation feedback are usable without horizontal scrolling.

#### Acceptance Scenarios

1. **Given** the customer opens the page at a 320 CSS-pixel-wide mobile viewport, **When** the page is displayed, **Then** all content fits the viewport without horizontal scrolling and all fields and actions remain usable.
2. **Given** the customer opens the page at a 390 CSS-pixel-wide mobile viewport, **When** the form is displayed, **Then** the Postal Code and Date of Birth fields are arranged vertically and do not overflow the form.
3. **Given** the customer opens the page at a 768 CSS-pixel-wide tablet viewport, **When** the page is displayed, **Then** the form remains within the viewport and its fields, validation feedback, and actions remain readable and usable.
4. **Given** the customer opens the page at a 1440 CSS-pixel-wide desktop viewport, **When** the page is displayed, **Then** the form is centered, has a readable maximum width, and does not stretch to fill the screen.
5. **Given** the customer submits invalid data at any supported viewport size, **When** validation feedback is displayed, **Then** the messages remain visible, readable, and do not cause horizontal overflow.
6. **Given** the customer uses any supported viewport size, **When** they complete and validate the form, **Then** responsive layout changes do not alter the form's validation behavior.

### User Story 4 - See the organization banner (Priority: P2)

As a customer, I want to see the organization's banner at the top of the page so that I can identify who is providing the account form.

**Independent Test**: Open the page at desktop and mobile viewport sizes and verify that the banner spans the top of the page and has an accessible name.

#### Acceptance Scenarios

1. **Given** the customer opens the page, **When** the page is displayed, **Then** the supplied `src/components/Banner.png` appears as the banner background.
2. **Given** the customer opens the page at a supported viewport size, **When** the banner is displayed, **Then** it spans the page width and displays the artwork without black padding.
3. **Given** the customer uses assistive technology, **When** the banner is encountered, **Then** it has an accessible name identifying Canaccede Financial Group and its support message.

### User Story 5 - Read customer payment information (Priority: P1)

As a customer, I want to read an introduction to the payment portal beside the verification form so that I understand how to make a payment and request assistance.

**Independent Test**: Open the page at desktop and mobile viewport sizes and verify that the welcome information is readable and the form remains usable.

#### Acceptance Scenarios

1. **Given** the customer opens the page on a desktop, **When** the payment portal is displayed, **Then** the welcome title and information appear to the left of the verification form.
2. **Given** the customer opens the page on a narrow viewport, **When** the payment portal is displayed, **Then** the welcome information appears before the form without horizontal scrolling.
3. **Given** the customer reads the welcome information, **When** the text is displayed, **Then** it explains secure ZoomRails payments, identity authentication, and how to get customer assistance in English.

### User Story 6 - View the complete page without scrolling (Priority: P2)

As a customer using a desktop or laptop, I want the banner, welcome information, verification form, and footer to fit in one screen so that I can see the complete page without vertical scrolling.

**Independent Test**: Open the page at 1366 × 768 and 1440 × 1000 CSS-pixel desktop viewports and verify that the complete page is visible without vertical scrolling.

#### Acceptance Scenarios

1. **Given** the customer opens the page at 1366 × 768 or 1440 × 1000 CSS pixels, **When** the page is displayed, **Then** the banner, welcome information, form, and footer are visible without vertical scrolling.
2. **Given** the customer opens the page on a viewport too short or narrow to fit all content legibly, **When** the page is displayed, **Then** all content remains readable and available through normal scrolling rather than being clipped or hidden.

## Requirements

### Functional Requirements

- **FR-001**: The frontend MUST be implemented with Vue.js.
- **FR-002**: All user-facing content MUST be in English.
- **FR-003**: The form MUST provide an Account Number text field that is required and accepts no more than 30 characters.
- **FR-004**: The form MUST provide an optional Postal Code field that accepts letters and numbers only. Leading zeros MUST be preserved.
- **FR-005**: The form MUST provide an optional Date of Birth field with a calendar date picker, required when Postal Code is empty.
- **FR-005a**: The Date of Birth picker MUST allow selection only for dates on or before the current date minus 18 calendar years. The cutoff date itself MUST be selectable.
- **FR-005b**: The picker MUST dynamically derive its latest selectable year and date from the current date; it MUST NOT use a hard-coded adult cutoff year.
- **FR-005c**: When the customer selects the cutoff year, the picker MUST disable or omit dates later than the exact cutoff date, including dates later in the cutoff month.
- **FR-006**: The form MUST require at least one of Postal Code or Date of Birth. Either field MAY be left empty when the other contains a value; both MAY be provided.
- **FR-007**: The form MUST provide a "Validate" button that runs local form validation and displays field-specific errors when applicable.
- **FR-008**: The form MUST report successful form validation only when Account Number and the Postal Code/Date of Birth requirement are satisfied and all provided values pass their field validation.
- **FR-009**: This feature MUST NOT make a backend/API request, verify account details against a remote system, or persist the entered values. Successful validation means only that the local form rules passed.
- **FR-010**: The frontend MUST NOT construct or execute SQL queries. All entered values MUST be treated as untrusted input; client-side validation MUST NOT be represented as protection against SQL injection.
- **FR-011**: If a future backend handles these values, it MUST validate them server-side and use parameterized database queries. This feature does not define or implement that backend.
- **FR-012**: Automated tests MUST cover required and length validation for Account Number, digits-only Postal Code validation, the either-or rule, Date of Birth selection, and valid/invalid outcomes.
- **FR-013**: The page MUST adapt its layout to mobile, tablet, and desktop viewport sizes without hiding or removing form content or functionality.
- **FR-014**: At viewport widths from 320 CSS pixels and above, the page MUST NOT require horizontal scrolling to view or use the page content.
- **FR-015**: Form fields, labels, validation feedback, and the Validate button MUST remain readable, visible, and usable at supported viewport sizes.
- **FR-016**: On narrow mobile viewports, the Postal Code and Date of Birth fields MUST stack vertically when side-by-side presentation would make them difficult to use.
- **FR-017**: The form MUST retain the same validation rules and behavior across viewport sizes.
- **FR-018**: Automated responsive tests MUST verify the page at minimum at viewport widths of 320, 390, 768, and 1440 CSS pixels, including a state with validation feedback displayed.
- **FR-019**: Automated tests MUST cover the adult date cutoff, including the cutoff date, the first disallowed date, available years, and recalculation when the current date changes.
- **FR-020**: The supplied `src/components/Banner.png` MUST appear as a centered, non-repeating background spanning the full page width without black padding.
- **FR-021**: The banner MUST have an accessible name identifying Canaccede Financial Group and its support message.
- **FR-022**: The page MUST display the English welcome title and customer payment information to the left of the verification form on desktop viewports.
- **FR-023**: At narrow viewports, the customer payment information MUST appear before the form in a single-column layout without horizontal scrolling.
- **FR-024**: At desktop viewports of 1366 × 768 and 1440 × 1000 CSS pixels, the banner, customer payment information, form, and footer MUST fit without vertical scrolling.
- **FR-025**: If the viewport is too short or narrow to fit all page content legibly, the page MUST preserve readable content and allow normal scrolling instead of clipping or hiding content.

### Key Entities

- **Account Number**: Required customer-provided text, with a maximum length of 30 characters.
- **Postal Code**: Optional customer-provided digits-only text; required when Date of Birth is empty.
- **Date of Birth**: Optional customer-selected calendar date on or before the date 18 calendar years before today; required when Postal Code is empty.
- **Adult eligibility cutoff**: The current date minus 18 calendar years, calculated at runtime. The cutoff date is included; later dates are not eligible.
- **Organization banner**: The supplied Canaccede Financial Group image displayed above the form as a CSS background with an accessible name.
- **Customer payment information**: An English welcome title and explanatory text about ZoomRails payments, identity authentication, and customer assistance.
- **Form Validation Result**: Local outcome indicating that all required fields and supplied values satisfy the form rules. It does not represent verification of an account or identity.

## Assumptions

- The "Validate" action performs local form validation only; the user confirmed that no backend verification is required for this feature.
- No maximum length or specific digit count was provided for Postal Code, so the specification does not impose one.
- Account Number is treated as text; no numeric-only restriction was requested.
- The minimum supported Date of Birth year remains as defined by the existing application; this feature only adds a dynamic maximum eligible date.
- The date picker uses the browser's local current date to calculate the adult eligibility cutoff.
- The exact date 18 calendar years before the current date counts as eligible; the cutoff is inclusive.

## Out of Scope

- Account or identity verification against a backend, API, or database.
- Saving, transmitting, or retaining entered customer data.
- Backend SQL implementation or database access.

## Success Criteria

- **SC-001**: A customer can enter an Account Number of up to 30 characters, and the form prevents entry beyond that limit.
- **SC-002**: The form rejects an empty Account Number and Postal Code values containing non-digit characters, with clear English validation messages.
- **SC-003**: The form passes local validation when Account Number is valid and at least one of Postal Code or Date of Birth is valid; it rejects the form when both are empty.
- **SC-004**: Customers can select Date of Birth only on or before the current date minus 18 calendar years; the cutoff date is accepted and later dates are unavailable.
- **SC-005**: Automated tests cover every functional requirement and all acceptance scenarios.
- **SC-006**: Validation does not send entered values to a backend or execute database queries.
- **SC-007**: At 320, 390, 768, and 1440 CSS-pixel viewport widths, all page content is usable without horizontal scrolling.
- **SC-008**: At narrow mobile widths, the two optional identity fields are displayed vertically, and no field, button, or validation message is clipped.
- **SC-009**: The same valid and invalid form scenarios produce the same results at mobile, tablet, and desktop viewport sizes.
- **SC-010**: The date picker shows no year later than the year containing the adult eligibility cutoff and makes every later date in the cutoff year unavailable.
- **SC-011**: The adult eligibility cutoff updates automatically with the current date and is not tied to a fixed year.
- **SC-012**: The supplied banner appears above the form, scales without distortion or clipping at the supported viewport widths, and has meaningful alternative text.
- **SC-013**: At desktop viewports of 1366 × 768 and 1440 × 1000 CSS pixels, the entire page is visible without vertical scrolling.
