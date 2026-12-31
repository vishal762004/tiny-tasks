export function verificationSentMessage(email, emulatorMode) {
  if (emulatorMode) {
    return `Your local test account was created for ${email}. Firebase Auth Emulator does not send email. In the terminal running \"npm run emulators\", find the newest link beginning \"To verify the email address ${email}\" and open it in your browser. Then return here and sign in. This account is stored only in your local emulator.`;
  }

  return 'Check your inbox for a verification link.';
}

export function verificationResentMessage(email, emulatorMode) {
  if (emulatorMode) {
    return `A new local verification link was generated for ${email}; no email was sent. Open the newest \"To verify the email address ${email}\" link printed in the terminal running \"npm run emulators\".`;
  }

  return 'Check your inbox for a new verification link.';
}

export function passwordResetSentMessage(email, emulatorMode) {
  if (emulatorMode) {
    return `A local password-reset link was generated for ${email}; no email was sent. Find the newest mode=resetPassword action link in the terminal running \"npm run emulators\". If the link contains newPassword=YOUR_NEW_PASSWORD, replace that value with your new local test password before opening it.`;
  }

  return 'Check your inbox for password-reset instructions. If you do not see the email, check your Spam or Junk folder.';
}

export function missingAccountMessage(emulatorMode) {
  if (emulatorMode) {
    return 'No account with this email exists in the current local test emulator, or its saved data was not loaded. Create the test account again, or check that the emulator was started with its saved data. Local test accounts are separate from production accounts.';
  }

  return 'Your email or password is incorrect.';
}

export function invalidCredentialsMessage(emulatorMode) {
  if (emulatorMode) {
    return 'No matching local test account was found, or the password is incorrect. Create the account in this local emulator or check the password.';
  }

  return 'Your email or password is incorrect.';
}
