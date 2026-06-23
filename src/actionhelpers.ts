import { type Page } from '@playwright/test';

export class ActionHelpers {
  readonly page: Page;

  constructor(page: Page) {
    this.page = page;
  }

  async goto(url: string) {
    await this.page.goto(url);
  }

  async fillTextboxByName(name: string, value: string) {
    const input = this.page.getByRole('textbox', { name });
    await input.click();
    await input.fill(value);
  }

  async pressKeyOnTextbox(name: string, key: string) {
    await this.page.getByRole('textbox', { name }).press(key);
  }

  async clickButtonByName(name: string) {
    await this.page.getByRole('button', { name }).click();
  }

  async clickText(text: string) {
    await this.page.getByText(text).click().catch(() => {});
  }

  async loginFacebook(email: string, password: string) {
    await this.page.goto('https://www.facebook.com/');
    await this.fillTextboxByName('Email address or mobile number', email);
    await this.pressKeyOnTextbox('Email address or mobile number', 'Tab');
    await this.fillTextboxByName('Password', password);
    await this.clickButtonByName('Log in');
  }
}
