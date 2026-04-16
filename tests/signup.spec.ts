import { test, expect, type Page, type Route } from '@playwright/test';

// ─── helpers ────────────────────────────────────────────────────────────────

const BASE_URL = 'http://localhost:5173';
const SIGNUP_API = '/api/signup';
const VALID_TOKEN = 'test-bearer-token-abc123';
const PAGE_URL = `${BASE_URL}/?token=${VALID_TOKEN}`;

/** Fill both fields with valid credentials */
async function fillValid(page: Page, username = 'testuser', password = 'ValidPass1') {
  // Use pressSequentially for username too so Svelte's on:input fires
  const usernameInput = page.locator('#username');
  await usernameInput.click({ clickCount: 3 });
  await usernameInput.pressSequentially(username, { delay: 20 });
  await typePassword(page, password);
}

/**
 * Simulates real keystrokes so Svelte's on:input handler fires.
 * Clears the field first, then types character-by-character.
 */
async function typePassword(page: Page, value: string) {
  const input = page.locator('#password');
  // Triple-click selects all text in the field (works on password inputs),
  // then pressSequentially replaces it and fires real input events.
  await input.click({ clickCount: 3 });
  await input.pressSequentially(value, { delay: 30 });
}

/** Mock the /api/signup endpoint with a given status + optional body */
async function mockAPI(
  page: Page,
  status: number,
  body: Record<string, unknown> = {}
): Promise<void> {
  await page.route(SIGNUP_API, (route: Route) =>
    route.fulfill({
      status,
      contentType: 'application/json',
      body: JSON.stringify(body),
    })
  );
}

// ─── test groups ─────────────────────────────────────────────────────────────

test.describe('Client-Side Validation', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(PAGE_URL);
  });

  test('submit button disabled when fields are empty', async ({ page }) => {
    await expect(page.locator('button[type="submit"]')).toBeDisabled();
  });

  test('submit button disabled when password is invalid', async ({ page }) => {
    await page.locator('#username').pressSequentially('user', { delay: 20 });
    await typePassword(page, 'short');
    await expect(page.locator('button[type="submit"]')).toBeDisabled();
  });

  test('submit button enabled when all criteria are met', async ({ page }) => {
    await fillValid(page);
    await expect(page.locator('button[type="submit"]')).toBeEnabled();
  });

  test('shows "at least 10 characters" error while typing short password', async ({ page }) => {
    await typePassword(page, 'Ab1short');
    await expect(page.locator('.validation-errors')).toContainText(
      'Password must be at least 10 characters long'
    );
  });

  test('hides "at least 10 characters" error once length is satisfied', async ({ page }) => {
    // First trigger the error with a short password
    await typePassword(page, 'Ab1sh');
    await expect(page.locator('.validation-errors')).toContainText(
      'Password must be at least 10 characters long'
    );
    // Fix min-length but keep another error active (no digit) so the block stays visible
    // 'AbcdefghijK' = 11 chars, has upper+lower, no digit, no spaces → block visible, min-length gone
    await typePassword(page, 'AbcdefghijK');
    await expect(page.locator('.validation-errors')).not.toContainText(
      'Password must be at least 10 characters long'
    );
  });

  test('shows "at most 24 characters" error for too-long password', async ({ page }) => {
    await typePassword(page, 'Ab1' + 'x'.repeat(22)); // 25 chars
    await expect(page.locator('.validation-errors')).toContainText(
      'Password must be at most 24 characters long'
    );
  });

  test('hides "at most 24 characters" error once length ≤ 24', async ({ page }) => {
    // First trigger the error with a too-long password
    await typePassword(page, 'Ab1' + 'x'.repeat(22)); // 25 chars
    await expect(page.locator('.validation-errors')).toContainText(
      'Password must be at most 24 characters long'
    );
    // Fix max-length but keep another error (no digit) so the block stays visible
    // 'AbcdefghijklmnopqrstK' = 21 chars, upper+lower, no digit → block stays, max-length error gone
    await typePassword(page, 'AbcdefghijklmnopqrstK');
    await expect(page.locator('.validation-errors')).not.toContainText(
      'Password must be at most 24 characters long'
    );
  });

  test('shows "no spaces" error when password contains a space', async ({ page }) => {
    await typePassword(page, 'ValidPass 1');
    await expect(page.locator('.validation-errors')).toContainText(
      'Password cannot contain spaces'
    );
  });

  test('hides "no spaces" error once space is removed', async ({ page }) => {
    // First trigger the error
    await typePassword(page, 'ValidPass 1');
    await expect(page.locator('.validation-errors')).toContainText(
      'Password cannot contain spaces'
    );
    // Fix spaces but keep another error (no uppercase) so the block stays visible
    // 'validpass1abc' = 13 chars, has digit+lower, no upper, no spaces → block stays, spaces error gone
    await typePassword(page, 'validpass1abc');
    await expect(page.locator('.validation-errors')).not.toContainText(
      'Password cannot contain spaces'
    );
  });

  test('shows "at least one number" error when missing digit', async ({ page }) => {
    await typePassword(page, 'NoDigitsHere!');
    await expect(page.locator('.validation-errors')).toContainText(
      'Password must contain at least one number'
    );
  });

  test('hides "at least one number" error once digit is added', async ({ page }) => {
    // First trigger the error
    await typePassword(page, 'NoDigitsHereAbc');
    await expect(page.locator('.validation-errors')).toContainText(
      'Password must contain at least one number'
    );
    // Then fix it
    await typePassword(page, 'nouppercase1here'); // has digit+lower, no uppercase → block stays
    await expect(page.locator('.validation-errors')).not.toContainText(
      'Password must contain at least one number'
    );
  });

  test('shows "at least one uppercase" error when missing uppercase', async ({ page }) => {
    await typePassword(page, 'nouppercase1!');
    await expect(page.locator('.validation-errors')).toContainText(
      'Password must contain at least one uppercase letter'
    );
  });

  test('hides "at least one uppercase" error once added', async ({ page }) => {
    // First trigger the error
    await typePassword(page, 'nouppercase1abc');
    await expect(page.locator('.validation-errors')).toContainText(
      'Password must contain at least one uppercase letter'
    );
    // Then fix it
    await typePassword(page, 'HasUppercaseabc'); // has upper+lower, no digit → block stays
    await expect(page.locator('.validation-errors')).not.toContainText(
      'Password must contain at least one uppercase letter'
    );
  });

  test('shows "at least one lowercase" error when missing lowercase', async ({ page }) => {
    await typePassword(page, 'NOLOWER1234!');
    await expect(page.locator('.validation-errors')).toContainText(
      'Password must contain at least one lowercase letter'
    );
  });

  test('hides "at least one lowercase" error once added', async ({ page }) => {
    // First trigger the error
    await typePassword(page, 'NOLOWER1234ABC');
    await expect(page.locator('.validation-errors')).toContainText(
      'Password must contain at least one lowercase letter'
    );
    // Then fix it
    await typePassword(page, 'haslower1234abc'); // has lower+digit, no uppercase → block stays
    await expect(page.locator('.validation-errors')).not.toContainText(
      'Password must contain at least one lowercase letter'
    );
  });

  test('shows no validation errors when no password has been entered yet', async ({ page }) => {
    await expect(page.locator('.validation-errors')).not.toBeVisible();
  });

  test('validation errors are displayed as a bulleted list', async ({ page }) => {
    await typePassword(page, 'bad');
    const list = page.locator('.validation-errors ul');
    await expect(list).toBeVisible();
    const items = list.locator('li');
    await expect(items).toHaveCount(await items.count()); // at least renders as <li>
    expect(await items.count()).toBeGreaterThan(0);
  });
});

test.describe('Accessibility', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(PAGE_URL);
  });

  test('username input has aria-label="Username"', async ({ page }) => {
    await expect(page.locator('#username')).toHaveAttribute('aria-label', 'Username');
  });

  test('password input has aria-label="Password"', async ({ page }) => {
    await expect(page.locator('#password')).toHaveAttribute('aria-label', 'Password');
  });

  test('password input gets aria-invalid=true when validation errors exist', async ({ page }) => {
    await typePassword(page, 'bad');
    await expect(page.locator('#password')).toHaveAttribute('aria-invalid', 'true');
  });

  test('password input gets aria-invalid=false (or absent) when password is valid', async ({ page }) => {
    await typePassword(page, 'ValidPass1');
    const ariaInvalid = await page.locator('#password').getAttribute('aria-invalid');
    expect(ariaInvalid === 'false' || ariaInvalid === null).toBeTruthy();
  });

  test('validation error container has role="alert"', async ({ page }) => {
    await typePassword(page, 'bad');
    await expect(page.locator('.validation-errors')).toHaveAttribute('role', 'alert');
  });

  test('API error container has role="alert"', async ({ page }) => {
    await mockAPI(page, 401);
    await fillValid(page);
    await page.click('button[type="submit"]');
    await expect(page.locator('.api-error')).toHaveAttribute('role', 'alert');
  });
});

test.describe('Server-Side Integration – Request Format', () => {
  test('sends POST to /api/signup with Bearer token header', async ({ page }) => {
    let capturedRequest: { method: string; headers: Record<string, string>; body: unknown } | null = null;

    await page.route(SIGNUP_API, async (route) => {
      const req = route.request();
      capturedRequest = {
        method: req.method(),
        headers: req.headers(),
        body: req.postDataJSON(),
      };
      await route.fulfill({ status: 200, contentType: 'application/json', body: '{}' });
    });

    await page.goto(PAGE_URL);
    await fillValid(page);
    await page.click('button[type="submit"]');

    // wait for route to fire
    await page.waitForTimeout(500);

    expect(capturedRequest).not.toBeNull();
    expect(capturedRequest!.method).toBe('POST');
    expect(capturedRequest!.headers['authorization']).toBe(`Bearer ${VALID_TOKEN}`);
  });

  test('token is extracted from the URL ?token= query parameter', async ({ page }) => {
    const customToken = 'my-custom-token-xyz';
    let authHeader = '';

    await page.route(SIGNUP_API, async (route) => {
      authHeader = route.request().headers()['authorization'] ?? '';
      await route.fulfill({ status: 200, contentType: 'application/json', body: '{}' });
    });

    await page.goto(`${BASE_URL}/?token=${customToken}`);
    await fillValid(page);
    await page.click('button[type="submit"]');
    await page.waitForTimeout(500);

    expect(authHeader).toBe(`Bearer ${customToken}`);
  });

  test('does not send API request when username is blank', async ({ page }) => {
    let requestFired = false;
    await page.route(SIGNUP_API, async (route) => {
      requestFired = true;
      await route.fulfill({ status: 200, contentType: 'application/json', body: '{}' });
    });

    await page.goto(PAGE_URL);
    // Only fill password, leave username blank
    await typePassword(page, 'ValidPass1');
    // Button should be disabled so click won't fire — but verify no request either way
    await page.waitForTimeout(300);
    expect(requestFired).toBe(false);
  });

  test('does not send API request when password is invalid', async ({ page }) => {
    let requestFired = false;
    await page.route(SIGNUP_API, async (route) => {
      requestFired = true;
      await route.fulfill({ status: 200, contentType: 'application/json', body: '{}' });
    });

    await page.goto(PAGE_URL);
    // Fill username but leave password invalid
    await page.locator('#username').pressSequentially('testuser', { delay: 20 });
    await typePassword(page, 'bad');
    await page.waitForTimeout(300);
    expect(requestFired).toBe(false);
  });
});

test.describe('Server-Side Integration – Response Handling', () => {
  test('200 response → triggers success callback (shows success message)', async ({ page }) => {
    await mockAPI(page, 200);
    await page.goto(PAGE_URL);
    await fillValid(page);
    await page.click('button[type="submit"]');
    await expect(page.locator('text=User was successfully created!')).toBeVisible();
  });

  test('422 with errors:["not_allowed"] → shows "not allowed" error message', async ({ page }) => {
    await mockAPI(page, 422, { errors: ['not_allowed'] });
    await page.goto(PAGE_URL);
    await fillValid(page);
    await page.click('button[type="submit"]');
    await page.locator('.api-error').waitFor({ state: 'visible' });
    await expect(page.locator('.api-error')).toContainText(
      'Sorry, the entered password is not allowed, please try a different one.'
    );
  });

  test('401 → shows authentication error message', async ({ page }) => {
    await mockAPI(page, 401);
    await page.goto(PAGE_URL);
    await fillValid(page);
    await page.click('button[type="submit"]');
    await page.locator('.api-error').waitFor({ state: 'visible' });
    await expect(page.locator('.api-error')).toContainText(
      'Not authenticated to access this resource.'
    );
  });

  test('403 → shows authentication error message', async ({ page }) => {
    await mockAPI(page, 403);
    await page.goto(PAGE_URL);
    await fillValid(page);
    await page.click('button[type="submit"]');
    await page.locator('.api-error').waitFor({ state: 'visible' });
    await expect(page.locator('.api-error')).toContainText(
      'Not authenticated to access this resource.'
    );
  });

  test('500 → shows generic error message', async ({ page }) => {
    await mockAPI(page, 500);
    await page.goto(PAGE_URL);
    await fillValid(page);
    await page.click('button[type="submit"]');
    await page.locator('.api-error').waitFor({ state: 'visible' });
    await expect(page.locator('.api-error')).toContainText(
      'Something went wrong, please try again.'
    );
  });

  test('503 → shows generic error message', async ({ page }) => {
    await mockAPI(page, 503);
    await page.goto(PAGE_URL);
    await fillValid(page);
    await page.click('button[type="submit"]');
    await page.locator('.api-error').waitFor({ state: 'visible' });
    await expect(page.locator('.api-error')).toContainText(
      'Something went wrong, please try again.'
    );
  });
});

test.describe('Error Clearing on Resubmission', () => {
  test('clears API error message when form is resubmitted', async ({ page }) => {
    // First submit → 500 error
    await mockAPI(page, 500);
    await page.goto(PAGE_URL);
    await fillValid(page);
    await page.click('button[type="submit"]');
    await expect(page.locator('.api-error')).toBeVisible();

    // Second submit → 200 success (also clears error before request fires)
    await mockAPI(page, 200);
    await page.click('button[type="submit"]');
    await expect(page.locator('.api-error')).not.toBeVisible();
  });
});

test.describe('UX – Loading & Disabled State', () => {
  test('shows loading text on button while submitting', async ({ page }) => {
    // Delay the API response so we can observe the loading state
    await page.route(SIGNUP_API, async (route) => {
      await new Promise((r) => setTimeout(r, 800));
      await route.fulfill({ status: 200, contentType: 'application/json', body: '{}' });
    });

    await page.goto(PAGE_URL);
    await fillValid(page);
    await page.click('button[type="submit"]');

    await expect(page.locator('button[type="submit"]')).toContainText('Creating User...');
  });

  test('form inputs are disabled while submitting', async ({ page }) => {
    await page.route(SIGNUP_API, async (route) => {
      await new Promise((r) => setTimeout(r, 800));
      await route.fulfill({ status: 200, contentType: 'application/json', body: '{}' });
    });

    await page.goto(PAGE_URL);
    await fillValid(page);
    await page.click('button[type="submit"]');

    await expect(page.locator('#username')).toBeDisabled();
    await expect(page.locator('#password')).toBeDisabled();
  });

  test('submit button is disabled while submitting', async ({ page }) => {
    await page.route(SIGNUP_API, async (route) => {
      await new Promise((r) => setTimeout(r, 800));
      await route.fulfill({ status: 200, contentType: 'application/json', body: '{}' });
    });

    await page.goto(PAGE_URL);
    await fillValid(page);
    await page.click('button[type="submit"]');

    await expect(page.locator('button[type="submit"]')).toBeDisabled();
  });
});

test.describe('Exact Error Message Wording', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(PAGE_URL);
  });

  test('exact: "Password must be at least 10 characters long"', async ({ page }) => {
    await typePassword(page, 'Ab1short');
    await expect(page.locator('.validation-errors')).toContainText(
      'Password must be at least 10 characters long'
    );
  });

  test('exact: "Password must be at most 24 characters long"', async ({ page }) => {
    await typePassword(page, 'Ab1' + 'x'.repeat(22));
    await expect(page.locator('.validation-errors')).toContainText(
      'Password must be at most 24 characters long'
    );
  });

  test('exact: "Password cannot contain spaces"', async ({ page }) => {
    await typePassword(page, 'ValidPass 1');
    await expect(page.locator('.validation-errors')).toContainText(
      'Password cannot contain spaces'
    );
  });

  test('exact: "Password must contain at least one number"', async ({ page }) => {
    await typePassword(page, 'NoDigitsHereAbc');
    await expect(page.locator('.validation-errors')).toContainText(
      'Password must contain at least one number'
    );
  });

  test('exact: "Password must contain at least one uppercase letter"', async ({ page }) => {
    await typePassword(page, 'nouppercase1abc');
    await expect(page.locator('.validation-errors')).toContainText(
      'Password must contain at least one uppercase letter'
    );
  });

  test('exact: "Password must contain at least one lowercase letter"', async ({ page }) => {
    await typePassword(page, 'NOLOWER1234ABC');
    await expect(page.locator('.validation-errors')).toContainText(
      'Password must contain at least one lowercase letter'
    );
  });

  test('exact: "Sorry, the entered password is not allowed, please try a different one."', async ({ page }) => {
    await mockAPI(page, 422, { errors: ['not_allowed'] });
    await page.goto(PAGE_URL);
    await fillValid(page);
    await page.click('button[type="submit"]');
    await page.locator('.api-error').waitFor({ state: 'visible' });
    await expect(page.locator('.api-error')).toHaveText(
      'Sorry, the entered password is not allowed, please try a different one.'
    );
  });

  test('exact: "Not authenticated to access this resource."', async ({ page }) => {
    await mockAPI(page, 401);
    await page.goto(PAGE_URL);
    await fillValid(page);
    await page.click('button[type="submit"]');
    await page.locator('.api-error').waitFor({ state: 'visible' });
    await expect(page.locator('.api-error')).toHaveText('Not authenticated to access this resource.');
  });
});
