# Getting Started Guide

## Setup

1. **Install dependencies:**
   ```bash
   cd svelte-form-validation
   pnpm install
   # or: npm install / yarn install
   ```

2. **Start the development server:**
   ```bash
   pnpm dev
   ```
   The app will be available at `http://localhost:5173`

3. **Access the form:**
   - Navigate to `http://localhost:5173/?token=test-token-123`
   - The `?token=` parameter is required for the form to send requests

## Running Tests

### Interactive UI Mode (Recommended for Development)
```bash
pnpm test:ui
```
This opens a browser UI where you can:
- See all tests
- Click to run individual tests
- Watch test execution in real-time
- See full debug information

### Headless Mode (CI/CD)
```bash
pnpm test
```
Runs all tests in headless mode. Good for CI/CD pipelines.

### Debug Mode
```bash
pnpm test:debug
```
Launches Playwright Inspector for step-by-step debugging.

### Watch Mode
```bash
pnpm test -- --watch
```
Re-runs tests on file changes.

## Understanding the API

The form submits to `/api/signup` via POST:

```
POST /api/signup HTTP/1.1
Authorization: Bearer {token-from-url}
Content-Type: application/json

{
  "username": "testuser",
  "password": "ValidPass1"
}
```

### Mock API Responses

**Success (200):**
```json
{ "success": true, "message": "User created successfully" }
```

**Password Not Allowed (422):**
```json
{ "errors": ["not_allowed"] }
```

**Unauthorized (401/403):**
```json
{ "error": "Unauthorized" }
```

## Modifying the Form

The form component is at `src/routes/create-user-form.svelte`. Key features:

- **Real-time validation**: Errors appear as user types
- **Validation rules**: Defined in `passwordCriteria` array
- **API integration**: `handleSubmit()` function with full error handling
- **Accessibility**: ARIA labels and roles throughout

### Adding New Validation Rules

```typescript
// In create-user-form.svelte, add to passwordCriteria array:
{
  id: 'my-rule',
  message: 'Password must include special characters',
  check: (pwd: string) => /[!@#$%^&*]/.test(pwd),
}
```

Then add a test in `tests/signup.spec.ts`:
```typescript
test('shows "special character" error when missing', async ({ page }) => {
  await typePassword(page, 'NoSpecialChars123');
  await expect(page.locator('.validation-errors')).toContainText(
    'Password must include special characters'
  );
});
```

## Build for Production

```bash
pnpm build
```

This creates an optimized production build in the `build/` directory.

## Deployment

The project can be deployed to:
- **Vercel** (recommended for SvelteKit)
- **Netlify**
- **AWS Amplify**
- **Traditional Node.js servers**

Just push to GitHub and connect to your deployment platform.

## Troubleshooting

### Tests failing?
1. Ensure dev server is running: `pnpm dev`
2. Check that form is accessible at `http://localhost:5173`
3. Clear browser cache and restart dev server

### Form not submitting?
1. Verify you have a token in the URL: `?token=any-token`
2. Check browser console for errors (F12)
3. Verify the `/api/signup` endpoint is working

### Tests timeout?
Increase timeout in `playwright.config.ts`:
```typescript
use: {
  navigationTimeout: 30000,
}
```

## Project Structure Overview

```
svelte-form-validation/
├── src/
│   ├── app.html              # HTML shell
│   ├── routes/
│   │   ├── +layout.svelte    # Root layout
│   │   ├── +page.svelte      # Home page
│   │   ├── create-user-form.svelte  # Main form component
│   │   └── api/
│   │       └── signup/
│   │           └── +server.ts       # Mock API endpoint
│   └── lib/assets/index.css
├── tests/
│   └── signup.spec.ts        # 40+ end-to-end tests
├── package.json
├── vite.config.ts
├── svelte.config.js
├── playwright.config.ts
└── README.md
```

## Next Steps

1. **Customize the form styling**: Edit `src/routes/create-user-form.svelte` styles section
2. **Add backend API**: Replace mock endpoint in `src/routes/api/signup/+server.ts`
3. **Deploy to GitHub Pages or Vercel**
4. **Share your portfolio project!**

## Need Help?

- [Svelte Docs](https://svelte.dev)
- [SvelteKit Docs](https://kit.svelte.dev)
- [Playwright Docs](https://playwright.dev)
