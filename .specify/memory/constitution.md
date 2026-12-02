# Project Constitution: Digital Payment Page Frontend

## Core Principles

### I. Clean Code

- Code MUST be clear, readable, and consistent with the project's established language and framework conventions.
- Names MUST communicate intent. Functions and components MUST remain focused and avoid unnecessary complexity.
- Changes MUST stay within the requested scope and preserve existing behavior unless an intentional change is documented.

### II. Modular Architecture and Separation of Responsibilities

- The application MUST separate presentation, state management, business rules, and data access.
- UI components MUST focus on rendering and user interaction; business rules and data access MUST live in appropriately focused modules.
- Modules MUST expose clear interfaces, minimize coupling, and avoid circular dependencies.
- Abstractions MUST be introduced only when they address a concrete need.

### III. Security by Default

- All external input MUST be validated before use, and authorization MUST be enforced for protected operations.
- Secrets and sensitive data MUST NOT be committed to source control, exposed in client bundles, or returned unnecessarily in API responses.
- Client-side validation MUST NOT replace server-side validation or authorization.
- Errors MUST be handled without exposing credentials, internal implementation details, or sensitive data.

### IV. Reuse with Purpose

- Shared behavior MUST be implemented once when a clear, stable abstraction exists.
- Reuse MUST reduce real duplication without introducing needless generic helpers, frameworks, or indirection.
- Shared components, utilities, and API contracts MUST behave consistently across the application.

### V. Automated Tests for Every Feature

- Every new or changed feature MUST include automated tests for its observable behavior.
- Tests MUST cover relevant success and failure cases, including validation, permissions, and important edge cases where applicable.
- A bug fix MUST include a regression test that fails before the fix.
- Tests MUST be repeatable and isolated from unrelated shared state.
- Changes MUST pass the relevant test suite before they are considered complete.

### VI. Parameterized Database Queries

- Any database query containing variable values MUST use parameter binding through the project's ORM, query builder, or explicit prepared statements.
- User-controlled or external input MUST NOT be interpolated or concatenated into SQL.
- Dynamic SQL identifiers or ordering MUST be selected from explicit allowlists.

### VII. English as the Project Language

- All new functionality MUST be implemented in English, including identifiers, user-facing text, comments, tests, and technical documentation.
- Existing non-English functionality touched by a change SHOULD be translated to English when doing so is within scope and preserves the intended behavior.

## Implementation Standards

- Follow the architecture and conventions established by the frontend framework and the existing project.
- Keep API integration explicit and handle loading, success, empty, and error states appropriately.
- Update relevant documentation when setup, configuration, or user-facing behavior changes.
- Add dependencies only when existing project capabilities cannot reasonably meet the requirement.

## Governance

- This constitution takes precedence over conflicting local conventions. Any exception MUST be justified in the relevant specification or code review.
- Each change MUST be checked against the applicable principles, and deliberate exceptions MUST be documented.
- Amendments MUST update the constitution version and amendment date and MUST keep related templates and project practices consistent.

**Version**: 1.0.0  
**Ratified**: 2026-11-27  
**Last Amended**: 2026-11-27
