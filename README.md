# Zlata: TypeScript fix for forgotPassword email

Scope: `src/collections/Users.ts` only.

## Change
Payload 3.94.2 types allow the argument of `generateEmailHTML` to be undefined. Replace direct destructuring `({ token })` with `(args)` and guard `args?.token` before building the reset link. If no token is present, throw an error rather than emailing a malformed link.

## Install

```bash
cd ~/zlo
unzip -o zlo-users-types-fix.zip
npx tsc --noEmit
npm run build
```

If both commands pass, test a real password reset request using a test user. No database or email adapter changes required.
