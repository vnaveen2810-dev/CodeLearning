import { type Locator, type Page } from "@playwright/test";

export class AmazonHomePage {
    readonly continueShoppingButton: Locator;
    readonly signInLink: Locator;
    readonly emailInput: Locator;
    readonly continueButton: Locator;
    readonly newCustomerHeading: Locator;

    constructor(public page: Page) {
        this.page = page;
        this.continueShoppingButton = this.page.getByRole('button', { name: 'Continue shopping' });
        this.signInLink = this.page.getByRole('link', { name: 'Hello, sign in Account & Lists' });
        this.emailInput = this.page.getByRole('textbox', { name: 'Enter mobile number or email' });
        this.continueButton = this.page.getByRole('button', { name: 'Continue' });
        this.newCustomerHeading = this.page.getByRole('heading', { name: `Looks like you're new to` });
    }

    async gotoHomepage() {
        await this.page.goto('https://www.amazon.com/');
    }

    async proceedToSignIn() {
        await this.continueShoppingButton.click().catch(() => { });
        await this.signInLink.click();
    }

    async enterEmail(email: string) {
        await this.emailInput.click();
        await this.emailInput.fill(email);
    }

    async submitEmail() {
        await this.continueButton.click();
    }

    async verifyNewCustomerHeading() {
        await this.newCustomerHeading.click();
    }

    async loginWithEmail(email: string) {
        await this.gotoHomepage();
        await this.proceedToSignIn();
        await this.enterEmail(email);
        await this.submitEmail();
        await this.verifyNewCustomerHeading();
    }
}