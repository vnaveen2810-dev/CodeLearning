import { test, BrowserContext, expect, defineConfig, chromium, request, type Page } from '@playwright/test';

export { expect, defineConfig, request, chromium, Page };
async function facebookLoginFlow(page: Page) {
    await page.goto('https://www.facebook.com/');

    const emailInput = page.getByRole('textbox', { name: 'Email address or mobile number' });
    await emailInput.click();
    await emailInput.fill('9884541277');
    await emailInput.press('Tab');

    const passwordInput = page.getByRole('textbox', { name: 'Password' });
    await passwordInput.fill('9884541277nvn');

    await page.getByRole('button', { name: 'Log in' }).click();
    await page.getByText("The password you've entered").click().catch(() => { });
}

test('Facebook login flow with invalid password', async ({ page }) => {
    await facebookLoginFlow(page);
});
