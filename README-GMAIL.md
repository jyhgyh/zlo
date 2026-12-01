# Gmail SMTP for ZLATA (local Next.js / Payload 3)

## Files changed

- `src/payload.config.ts`: adds a Gmail SMTP adapter, enabled only when both credentials exist; preserves all existing collections including Projects.
- `src/collections/ContactMessages.ts`: sends a plain-text email when a new message is created; preserves admin access restrictions and the existing status safeguard. SMTP errors are logged and do not remove the saved message.
- `.env.gmail.example`: EXAMPLE ONLY — do not replace your existing `.env` file.

This patch was based on the last `zlo-shop-portfolio-contact-ready.zip` release. If you have independently modified `payload.config.ts` or `ContactMessages.ts` afterward, compare/merge the patch rather than overwriting your changes.

## 1. Prepare Google Account

1. Create a dedicated Gmail mailbox, or use one you already own.
2. In Google Account security, enable 2-Step Verification.
3. Go to https://myaccount.google.com/apppasswords and generate an App Password named, for example, `Zlata Local Site`.
4. Copy the 16-character App Password into the local `.env` (not into GitHub, chats, or code).
5. An App Password can be unavailable for some account/security setups. Never use your standard Google login password as a substitute.

## 2. Install

```sh
cd ~/zlo
# Save a Git commit or copies of the files first.
# Copy this ZIP into ~/zlo, then:
unzip -o zlo-gmail-smtp-patch.zip
. "$HOME/.nvm/nvm.sh"
nvm use 22
npm install "@payloadcms/email-nodemailer@$(node -p 'require("payload/package.json").version')"
```

This package version is pinned to the locally installed Payload version to avoid mix-and-match releases.

## 3. Add values to your EXISTING .env

```dotenv
SMTP_USER=your-new-gmail@gmail.com
SMTP_APP_PASSWORD="your-google-app-password"
CONTACT_NOTIFICATION_EMAIL=your-new-gmail@gmail.com
```

Never replace the `.env` file with `.env.gmail.example`, as it would erase existing database and Stripe settings.
The App Password is not your regular Google password. Whitespace is stripped from it by the adapter config.

## 4. Check and test

```sh
npx tsc --noEmit
npm run dev
```

Open `http://localhost:3000/en/contact` and submit a test inquiry with a real test sender address. Verify:

- A new document appears under Payload Admin > Contact Messages.
- An email appears in `CONTACT_NOTIFICATION_EMAIL` inbox. If you used the exact same Gmail account as the sender and recipient, also inspect Sent/All Mail and Spam.
- Click Reply: your email client should address the visitor, not your SMTP Gmail address, because Reply-To is set.
- If Gmail rejects the connection, inspect the server terminal. The message should still be in Payload.

No database migration and no new tables are required.

## Password reset

Configuring SMTP enables Payload to actually send built-in auth messages. The default Payload password-reset email points to its admin interface. The custom PUBLIC account recovery page and email link for customers must be implemented/tested separately; SMTP alone does not provide it.

## Important for deployment

- A personal Gmail account is sufficient for local testing and low-volume emails, not recommended for a production store. Google can rate-limit/block repeated sends.
- Before production, add anti-spam/rate-limiting to the public contact submission path; Payload's public create endpoint can be abused to trigger emails.
- On domain purchase, switch the adapter to a transactional mail provider or domain SMTP by updating server settings; the `ContactMessages` notification hook can remain unchanged.
- Never commit `.env` or the Gmail App Password to Git. Check `git status` before committing.
