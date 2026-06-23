import { test as baseTest } from '@playwright/test';
import { AmazonHomePage } from '../pages/amazon-homepage';

export const test = baseTest.extend<{
    amazonHomePage: AmazonHomePage;
}>({
    amazonHomePage: async ({ page }, use) => {
        await use(new AmazonHomePage(page));
    },
});