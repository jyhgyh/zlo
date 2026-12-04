# Zlata Art — Gmail password reset

This patch implements user-facing password recovery with Payload built-in auth and your existing Gmail SMTP adapter.

## Files
- `src/collections/Users.ts` — configures Payload reset token expiration (60 min), rate interval (60 s per account) and custom email link to the frontend.
- `src/app/(frontend)/[locale]/forgot-password/page.tsx` — existing placeholder page, now wired to a form.
- `src/app/(frontend)/[locale]/forgot-password/ForgotPasswordForm.tsx` — POST to Payload auth endpoint, with a generic success message to avoid revealing registered email addresses in the UI.
- `src/app/(frontend)/[locale]/reset-password/page.tsx` — new frontend page for token links.
- `src/app/(frontend)/[locale]/reset-password/ResetPasswordForm.tsx` — POST new password and token to Payload.
- `src/app/(frontend)/[locale]/login/page.tsx` — adds a Forgot password link.

## Install
1. Save current files in Git, and stop Next dev.
2. From project root: `unzip -o zlo-forgot-password-patch.zip`
3. Add `SITE_URL=http://localhost:3000` to `.env`. Use your real HTTPS domain when deployed. Do NOT share `.env`.
4. `. "$HOME/.nvm/nvm.sh" && nvm use 22`
5. `npx payload generate:types`
6. `npx tsc --noEmit`
7. `npm run dev`

## Functional test
- Log out. Open `/en/login` and click "Forgot password?".
- Enter an existing account email, receive the email in Gmail, and click the link.
- Set a new password, then login with it. Old password must no longer work.
- The same reset link should not work a second time.
- Submitting an unregistered email should not reveal account existence in the frontend message.
- For a real deployment, test expiry, rate limiting, email deliverability, and production HTTPS `SITE_URL`. More general rate limits against abuse are still recommended.

## Notes
- The email is in English and points to `/en/reset-password` by default, regardless of site language. This can be made multilingual when we implement i18n.
- Do not display or share reset tokens. Avoid attaching external analytics to the reset page.
- This patch does not change `payload.config.ts` or Gmail credentials.
- Files are based on the public `mailing` branch accessed on 2026-12-04; review `git diff` before committing.
