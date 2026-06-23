const fs = require('fs');
const path = require('path');
const nodemailer = require('nodemailer');

class EmailReporter {
    constructor() {
        this.stats = {
            total: 0,
            passed: 0,
            failed: 0,
            skipped: 0,
            timedOut: 0,
        };
    }

    onTestEnd(test, result) {
        this.stats.total += 1;
        if (result.status === 'passed') this.stats.passed += 1;
        if (result.status === 'failed') this.stats.failed += 1;
        if (result.status === 'skipped') this.stats.skipped += 1;
        if (result.status === 'timedOut') this.stats.timedOut += 1;
    }

    async onEnd(result) {
        const emailUser = process.env.EMAIL_USER;
        const emailPass = process.env.EMAIL_PASS;
        const emailTo = process.env.EMAIL_TO;
        const emailFrom = process.env.EMAIL_FROM;
        console.log(emailFrom, emailTo, emailUser, emailPass);

        if (!emailUser || !emailPass || !emailTo) {
            console.warn('Email reporter skipped because EMAIL_USER, EMAIL_PASS, or EMAIL_TO is not set.');
            return;
        }

        const status = result.status || (this.stats.failed > 0 ? 'failed' : 'passed');
        const summaryText = `Playwright test run finished.\n\nStatus: ${status}\nTotal: ${this.stats.total}\nPassed: ${this.stats.passed}\nFailed: ${this.stats.failed}\nSkipped: ${this.stats.skipped}\nTimed out: ${this.stats.timedOut}\n`;

        const attachments = [];
        const reportPath = path.resolve(process.cwd(), 'playwright-report', 'index.html');
        if (fs.existsSync(reportPath)) {
            attachments.push({
                filename: 'playwright-report.html',
                path: reportPath,
                contentType: 'text/html',
            });
        }

        const transporter = nodemailer.createTransport({
            service: 'gmail',
            auth: {
                user: emailUser,
                pass: emailPass,
            },
        });

        await transporter.sendMail({
            from: emailFrom,
            to: emailTo,
            subject: `Playwright test result: ${status}`,
            text: summaryText,
            html: `<pre>${summaryText}</pre>`,
            attachments,
        });

        console.log(`Email report sent to ${emailTo}`);
    }
}

module.exports = EmailReporter;
