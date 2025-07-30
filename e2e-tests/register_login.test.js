const { test, expect } = require('@playwright/test');
const fs = require('fs');

test('User can sign up and log in (debugging version)', async ({ page }) => {
  // 🔍 Log any frontend errors or warnings
  page.on('console', msg => {
    const type = msg.type();
    if (type === 'error' || type === 'warning') {
      console.log(`🚨 Frontend ${type}:`, msg.text());
    }
  });

  // 🔍 Log fetch calls from inside the browser
  await page.addInitScript(() => {
    const origFetch = window.fetch;
    window.fetch = async (...args) => {
      console.log('🎯 FETCH called with:', args[0]);
      return origFetch(...args);
    };
  });

  // 🚀 Go to frontend
  await page.goto('http://localhost:3000');

  // 🔒 Wait for login form to load fully
  await page.waitForSelector('input[name="email"]');
  await page.waitForFunction(() => typeof window.fetch === 'function');

  // 💬 Create unique test account
  const email = `user${Date.now()}@test.com`;
  const password = 'testpassword';

  console.log('📝 Registering:', email);

  // Navigate to registration form
  await page.click('text=Sign up');

  await page.locator('input[name="name"]').click();
  await page.keyboard.type('E2E Test User');

  await page.locator('input[name="email"]').click();
  await page.keyboard.type(email);

  await page.locator('input[name="password"]').click();
  await page.keyboard.type(password);

  await page.locator('input[name="confirmPassword"]').click();
  await page.keyboard.type(password);

  await page.getByRole('button', { name: 'Sign up' }).click();
  await page.waitForSelector('text=Create Games');
  console.log('✅ Successfully redirected to dashboard');
  await page.waitForTimeout(1500); // Let it redirect

    // Go to login
  
    // ✅ Check if redirected to dashboard or game screen
    try {
      await page.waitForSelector('text=Create Games', { timeout: 5000 });
      console.log('✅ Success: Redirected to dashboard');
    } catch (err) {
      console.log('❌ Still stuck on login page');
      //await page.screenshot({ path: 'stuck-login.png', fullPage: true });
      const html = await page.content();
      fs.writeFileSync('page_after_login.html', html);
      throw new Error('Login failed – user not redirected to dashboard.');
    }
  
    // Final assertion
    expect(await page.isVisible('text=Create Games')).toBeTruthy();

    // Then test the user can log out and log back in
    await page.click('text=Logout');
    await page.waitForSelector('input[name="email"]');
    console.log('🔄 Logged out and returned to login page');

    console.log('🔐 Logging back in with:', email);
    await page.fill('input[name="email"]', email);
    await page.fill('input[name="password"]', password);
    await page.getByRole('button', { name: 'Log in' }).click();

    await page.waitForSelector('text=Create Games');
    console.log('✅ Successfully logged in again with the registered account');
});
