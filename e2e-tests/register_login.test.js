const { test, expect } = require('@playwright/test');

test('User can sign up and log in', async ({ page }) => {

  await page.goto('http://localhost:3000');

  // === Register ===
  await page.click('text=Sign up');
  const email = `testuser+${Date.now()}@example.com`;

  // Register
  await page.goto('http://localhost:3000');
  await page.click('text=Sign up');
  await page.fill('input[name="name"]', 'Test User');
  await page.fill('input[name="email"]', email);
  await page.fill('input[name="password"]', 'password123');
  await page.fill('input[name="confirmPassword"]', 'password123');
  await page.click('text=Sign up');
  await page.waitForSelector('text=Log in');

  // Login
  await page.goto('http://localhost:3000');
  await page.click('text=Log in');
  await page.fill('input[name="email"]', email);
  await page.fill('input[name="password"]', 'password123');
  await page.click('text=Log in');

  // Wait and capture result
  await page.waitForTimeout(2000); // Just in case animation delay
  await page.screenshot({ path: 'after-login.png', fullPage: true });
  const html = await page.content();
  console.log("📄 Page HTML:\n", html.slice(0, 1000)); // first 1000 chars

  const found = await page.locator('text=Create Games').isVisible();
  expect(found).toBeTruthy();

});
