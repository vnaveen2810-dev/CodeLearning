import { test } from '../src/fixtures/base-page';

test('Amazon login page email entry flow', async ({ amazonHomePage }) => {
  await amazonHomePage.loginWithEmail('naveenvenkatesan@gmail.com');
});