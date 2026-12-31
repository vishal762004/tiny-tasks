/**
 * Tiny Tasks email delivery and reminder scheduler.
 *
 * IMPORTANT:
 * - This script must be owned and executed by tinytasks.notifications@gmail.com.
 * - The website must create loginEvents only after an explicit, successful user sign-in.
 *   Do not create loginEvents during automatic session restoration.
 * - Existing users are baselined once before the scheduler is activated.
 * - Very Important task reminder emails require emailRemindersEnabled === true plus an emailRemindersConsentAt timestamp.
 */

const OFFICIAL_TINY_TASKS_EMAIL = 'tinytasks.notifications@gmail.com';

const CONFIG = Object.freeze({
  PROJECT_ID: 'tiny-tasks-production',
  TIME_ZONE: 'Asia/Kolkata',
  APP_URL: 'https://tinytasks.web.app/',
  ADMIN_EMAIL: OFFICIAL_TINY_TASKS_EMAIL,
  SENDER_NAME: 'Tiny Tasks',
  PAGE_SIZE: 1000,
  MAX_EMAILS_PER_RUN: 10,
  DAILY_QUOTA_RESERVE: 10,
  REMINDER_GRACE_MINUTES: 10,
  NON_TASK_NOTIFICATION_INTERVAL_MINUTES: 5,
  EMAIL_CLAIM_STALE_MINUTES: 30,
  REQUIRE_EXPLICIT_REMINDER_OPT_IN: true,
  REMINDER_MILESTONES: [
    { stateField: 'sentTwoHoursScheduleKey', minutesBefore: 120, label: '2 hours' },
    { stateField: 'sentOneHourScheduleKey', minutesBefore: 60, label: '1 hour' },
    { stateField: 'sentThirtyMinutesScheduleKey', minutesBefore: 30, label: '30 minutes' },
    { stateField: 'sentTenMinutesScheduleKey', minutesBefore: 10, label: '10 minutes', graceMinutes: 5 },
    { stateField: 'sentFiveMinutesScheduleKey', minutesBefore: 5, label: '5 minutes', graceMinutes: 4 },
    { stateField: 'sentOneMinuteScheduleKey', minutesBefore: 1, label: '1 minute', graceMinutes: 1 }
  ]
});

const SCRIPT_PROPERTY_KEYS = Object.freeze({
  SUPPRESSION_COMPLETE_AT: 'TINY_TASKS_PRE_ACTIVATION_SUPPRESSION_AT',
  BASELINE_STARTED_AT: 'TINY_TASKS_NOTIFICATION_BASELINE_STARTED_AT',
  BASELINE_AT: 'TINY_TASKS_NOTIFICATION_BASELINE_AT'
});

/**
 * Returns the Google account executing this run and blocks project mail
 * operations unless it is the official Tiny Tasks account.
 */
function assertOfficialTinyTasksAccount_() {
  const effectiveEmail = String(Session.getEffectiveUser().getEmail() || '').trim().toLowerCase();
  if (!effectiveEmail) {
    throw new Error(
      'Google did not expose the executing account. Open this script while signed in as ' +
      OFFICIAL_TINY_TASKS_EMAIL + ' and authorize it again.'
    );
  }
  if (effectiveEmail !== OFFICIAL_TINY_TASKS_EMAIL) {
    throw new Error(
      'This script must run only as ' + OFFICIAL_TINY_TASKS_EMAIL +
      '. Current executing account: ' + effectiveEmail
    );
  }
  if (String(CONFIG.ADMIN_EMAIL).trim().toLowerCase() !== OFFICIAL_TINY_TASKS_EMAIL) {
    throw new Error('CONFIG.ADMIN_EMAIL must remain ' + OFFICIAL_TINY_TASKS_EMAIL + '.');
  }
  return effectiveEmail;
}

function assertAutomationReady_() {
  const properties = PropertiesService.getScriptProperties();
  const suppressionAt = properties.getProperty(SCRIPT_PROPERTY_KEYS.SUPPRESSION_COMPLETE_AT);
  const baselineAt = properties.getProperty(SCRIPT_PROPERTY_KEYS.BASELINE_AT);

  if (!suppressionAt) {
    throw new Error(
      'Before activation, run suppressPendingSignInEventsBeforeActivation once to suppress old sign-in events.'
    );
  }
  if (!baselineAt || !Date.parse(baselineAt)) {
    throw new Error(
      'Before activation, run initializeTinyTasksRegistrationNotificationBaseline once to mark existing users.'
    );
  }
}

/**
 * Installs exactly one one-minute scheduler trigger so the 1-minute reminder can be checked in time.
 * Run only after old events are suppressed and the existing-user baseline is complete.
 */
function installTinyTasksReminderTrigger() {
  assertOfficialTinyTasksAccount_();
  assertAutomationReady_();

  const matchingTriggers = ScriptApp.getProjectTriggers().filter(function (trigger) {
    return trigger.getHandlerFunction() === 'sendTinyTasksDueReminders';
  });

  matchingTriggers.forEach(function (trigger) {
    ScriptApp.deleteTrigger(trigger);
  });

  ScriptApp.newTrigger('sendTinyTasksDueReminders')
    .timeBased()
    .everyMinutes(1)
    .create();

  const installedCount = ScriptApp.getProjectTriggers().filter(function (trigger) {
    return trigger.getHandlerFunction() === 'sendTinyTasksDueReminders';
  }).length;

  if (installedCount !== 1) {
    throw new Error('Expected exactly one Tiny Tasks scheduler trigger; found ' + installedCount + '.');
  }

  console.log('Tiny Tasks scheduler installed by: ' + assertOfficialTinyTasksAccount_());
  console.log('Scheduler frequency: every 1 minute.');
}

/** Stops the Tiny Tasks email scheduler without deleting any user data. */
function removeTinyTasksReminderTrigger() {
  assertOfficialTinyTasksAccount_();
  const matchingTriggers = ScriptApp.getProjectTriggers().filter(function (trigger) {
    return trigger.getHandlerFunction() === 'sendTinyTasksDueReminders';
  });

  matchingTriggers.forEach(function (trigger) {
    ScriptApp.deleteTrigger(trigger);
  });

  console.log('Tiny Tasks scheduler triggers removed: ' + matchingTriggers.length);
  console.log('No Firestore user or task data was deleted.');
}

/**
 * Scheduled handler:
 * 1. New account: welcome email to user + registration alert to admin mailbox.
 * 2. Existing account: sign-in security email to that user only.
 * 3. Very Important reminders: user-only and explicit opt-in required.
 */
function sendTinyTasksDueReminders() {
  assertOfficialTinyTasksAccount_();
  assertAutomationReady_();

  const lock = LockService.getScriptLock();
  if (!lock.tryLock(1000)) {
    console.log('Another Tiny Tasks scheduler run is active; this run was skipped.');
    return;
  }

  const sendState = {
    sent: 0,
    quotaAtStart: MailApp.getRemainingDailyQuota(),
    quotaAtLastCheck: MailApp.getRemainingDailyQuota()
  };

  try {
    const users = listDocuments_('users');

    // The high-frequency reminder trigger runs every minute. Keep onboarding
    // and sign-in event processing at its original five-minute cadence to
    // avoid multiplying unrelated Firestore scans.
    const currentMinute = new Date().getMinutes();
    if (currentMinute % CONFIG.NON_TASK_NOTIFICATION_INTERVAL_MINUTES === 0) {
      try {
        sendTinyTasksNewUserNotifications_(sendState, users);
      } catch (error) {
        console.error('Tiny Tasks registration notifications failed:', safeErrorMessage_(error));
      }

      try {
        sendTinyTasksExistingSignInNotifications_(sendState, users);
      } catch (error) {
        console.error('Tiny Tasks sign-in notifications failed:', safeErrorMessage_(error));
      }
    }

    try {
      sendTinyTasksTaskReminders_(sendState, users);
    } catch (error) {
      console.error('Tiny Tasks task reminders failed:', safeErrorMessage_(error));
    }

    sendState.quotaAtLastCheck = MailApp.getRemainingDailyQuota();
    console.log('Tiny Tasks email recipients sent this run: ' + sendState.sent);
    console.log('Tiny Tasks daily quota at start: ' + sendState.quotaAtStart);
    console.log('Tiny Tasks remaining daily email quota: ' + sendState.quotaAtLastCheck);
    console.log('Email sender account: ' + OFFICIAL_TINY_TASKS_EMAIL);
  } finally {
    lock.releaseLock();
  }
}

function canSendEmail_(sendState) {
  if (sendState.sent >= CONFIG.MAX_EMAILS_PER_RUN) {
    return false;
  }

  sendState.quotaAtLastCheck = MailApp.getRemainingDailyQuota();
  return sendState.quotaAtLastCheck > CONFIG.DAILY_QUOTA_RESERVE;
}

/** Sends from the Apps Script owner's mailbox; MailApp does not support arbitrary From addresses. */
function sendEmail_(sendState, recipient, subject, body) {
  assertOfficialTinyTasksAccount_();

  const address = String(recipient || '').trim();
  if (!isValidEmailAddress_(address) || !canSendEmail_(sendState)) {
    return false;
  }

  MailApp.sendEmail(address, String(subject), String(body), {
    name: CONFIG.SENDER_NAME
  });
  sendState.sent += 1;
  return true;
}

function isValidEmailAddress_(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value || '').trim());
}

function safeErrorMessage_(error) {
  const message = error && error.message ? error.message : String(error || 'Unknown error');
  return String(message).slice(0, 500);
}

/**
 * Marks all accounts that existed at the baseline time as already welcomed
 * and already admin-notified. Newer accounts are left eligible for onboarding.
 *
 * This operation is resumable if Firestore fails part-way through, but cannot
 * be run again after it has completed.
 */
function initializeTinyTasksRegistrationNotificationBaseline() {
  assertOfficialTinyTasksAccount_();

  const properties = PropertiesService.getScriptProperties();
  if (properties.getProperty(SCRIPT_PROPERTY_KEYS.BASELINE_AT)) {
    throw new Error(
      'The Tiny Tasks registration baseline is already complete. Do not run it again.'
    );
  }
  if (!properties.getProperty(SCRIPT_PROPERTY_KEYS.SUPPRESSION_COMPLETE_AT)) {
    throw new Error(
      'Run suppressPendingSignInEventsBeforeActivation before initializing the registration baseline.'
    );
  }

  let baselineStartedAt = properties.getProperty(SCRIPT_PROPERTY_KEYS.BASELINE_STARTED_AT);
  if (!baselineStartedAt) {
    baselineStartedAt = new Date().toISOString();
    properties.setProperty(SCRIPT_PROPERTY_KEYS.BASELINE_STARTED_AT, baselineStartedAt);
  }

  const baselineTime = Date.parse(baselineStartedAt);
  if (!baselineTime) {
    throw new Error('The saved baseline start time is invalid. Contact the project maintainer before continuing.');
  }

  const users = listDocuments_('users');
  let existingAccountsMarked = 0;
  let newerAccountsLeftEligible = 0;
  let accountsWithMissingCreationTime = 0;

  users.forEach(function (userDoc) {
    const uid = getDocumentId_(userDoc);
    const profile = fields_(userDoc.fields || {});
    const createdAt = Date.parse(profile.authCreatedAt || profile.createdAt || '');

    // Missing creation time is treated conservatively as an existing account
    // so that a legacy user is never sent an unsolicited welcome/registration email.
    if (createdAt && createdAt >= baselineTime) {
      newerAccountsLeftEligible += 1;
      return;
    }

    if (!createdAt) {
      accountsWithMissingCreationTime += 1;
    }

    const statePath = userDocumentPath_(uid, 'notificationState/registration');
    const currentState = fields_((getDocument_(statePath) || {}).fields || {});
    const values = {};

    if (!currentState.welcomeSentAt) {
      values.welcomeSentAt = { timestampValue: baselineStartedAt };
    }
    if (!currentState.adminNotifiedAt) {
      values.adminNotifiedAt = { timestampValue: baselineStartedAt };
    }
    if (!currentState.initialLoginSuppressionDoneAt) {
      values.initialLoginSuppressionDoneAt = { timestampValue: baselineStartedAt };
    }

    if (Object.keys(values).length) {
      patchDocumentFields_(statePath, values);
    }
    existingAccountsMarked += 1;
  });

  // Write completion only after every existing profile has been handled.
  properties.setProperty(SCRIPT_PROPERTY_KEYS.BASELINE_AT, baselineStartedAt);
  properties.deleteProperty(SCRIPT_PROPERTY_KEYS.BASELINE_STARTED_AT);

  console.log('Registration baseline completed: ' + baselineStartedAt);
  console.log('Existing accounts marked as already notified: ' + existingAccountsMarked);
  console.log('Accounts created at/after baseline left eligible: ' + newerAccountsLeftEligible);
  console.log('Accounts with missing creation time conservatively treated as existing: ' + accountsWithMissingCreationTime);
}

/**
 * Handles new verified accounts that appear after the baseline.
 * The account receives a welcome email and the admin mailbox receives one
 * registration notice. The first sign-in event is suppressed so it does not
 * also produce a duplicate security alert.
 */
function sendTinyTasksNewUserNotifications_(sendState, users) {
  const properties = PropertiesService.getScriptProperties();
  const baselineAt = properties.getProperty(SCRIPT_PROPERTY_KEYS.BASELINE_AT);
  const baselineTime = Date.parse(baselineAt || '');

  if (!baselineTime) {
    throw new Error('Registration baseline is not initialized.');
  }

  users.forEach(function (userDoc) {
    try {
      if (!canSendEmail_(sendState)) {
        return;
      }

      const uid = getDocumentId_(userDoc);
      const profile = fields_(userDoc.fields || {});
      const email = String(profile.email || '').trim();
      const createdAtValue = profile.authCreatedAt || profile.createdAt || '';
      const accountCreatedAt = Date.parse(createdAtValue);

      if (!isValidEmailAddress_(email) || !accountCreatedAt) {
        return;
      }
      if (accountCreatedAt < baselineTime) {
        return;
      }
      // If the app stores an explicit false verification flag, do not email an unverified account.
      // The current app should create eligible account profiles only after verification.
      if (profile.emailVerified === false) {
        return;
      }

      const statePath = userDocumentPath_(uid, 'notificationState/registration');
      let stateFields = fields_((getDocument_(statePath) || {}).fields || {});

      if (!stateFields.welcomeSentAt) {
        const displayName = String(profile.displayName || 'there').slice(0, 80);
        const welcomeBody =
          'Hello ' + displayName + ',\n\n' +
          'Welcome to Tiny Tasks. Your account is ready. You can organise your tasks, set priorities and keep track of your progress.\n\n' +
          'Open Tiny Tasks: ' + CONFIG.APP_URL + '\n\n' +
          '— Tiny Tasks';

        const welcomeSent = sendTrackedEmail_(sendState, {
          statePath: statePath,
          sentField: 'welcomeSentAt',
          sendingField: 'welcomeSendingAt',
          attemptField: 'welcomeAttemptId',
          recipient: email,
          subject: 'Welcome to Tiny Tasks',
          body: welcomeBody
        });

        if (!welcomeSent) {
          return;
        }
        stateFields.welcomeSentAt = new Date().toISOString();
      }

      if (!stateFields.initialLoginSuppressionDoneAt) {
        suppressInitialLoginEvent_(uid, statePath);
        stateFields.initialLoginSuppressionDoneAt = new Date().toISOString();
      }

      if (!stateFields.adminNotifiedAt) {
        const adminBody =
          'A new verified Tiny Tasks account has been created.\n\n' +
          'Name: ' + String(profile.displayName || 'Not provided').slice(0, 80) + '\n' +
          'Email: ' + email + '\n' +
          'Created: ' + String(profile.createdAt || profile.authCreatedAt) + '\n\n' +
          'This notification is sent once per account.';

        const adminSent = sendTrackedEmail_(sendState, {
          statePath: statePath,
          sentField: 'adminNotifiedAt',
          sendingField: 'adminSendingAt',
          attemptField: 'adminAttemptId',
          recipient: CONFIG.ADMIN_EMAIL,
          subject: 'New Tiny Tasks registration',
          body: adminBody
        });

        if (!adminSent) {
          return;
        }
        stateFields.adminNotifiedAt = new Date().toISOString();
      }
    } catch (error) {
      console.error(
        'Registration notification processing failed for account ' + getDocumentId_(userDoc) +
        ': ' + safeErrorMessage_(error)
      );
    }
  });
}

/**
 * Existing accounts receive a security email only at their registered address.
 * No administrator email is sent for returning-user sign-ins.
 *
 * The website must write loginEvents only after explicit sign-in success;
 * automatic auth-session restoration must not create loginEvents.
 */
function sendTinyTasksExistingSignInNotifications_(sendState, users) {
  users.forEach(function (userDoc) {
    try {
      if (!canSendEmail_(sendState)) {
        return;
      }

      const uid = getDocumentId_(userDoc);
      const profile = fields_(userDoc.fields || {});
      const email = String(profile.email || '').trim();

      if (!isValidEmailAddress_(email) || profile.emailVerified === false) {
        return;
      }

      const registrationStatePath = userDocumentPath_(uid, 'notificationState/registration');
      const registration = fields_((getDocument_(registrationStatePath) || {}).fields || {});

      if (
        !registration.welcomeSentAt ||
        !registration.adminNotifiedAt ||
        !registration.initialLoginSuppressionDoneAt
      ) {
        return;
      }

      const eventsPath = userDocumentPath_(uid, 'loginEvents');
      const events = listDocuments_(eventsPath).sort(function (a, b) {
        const aTime = Date.parse(getFirestoreField_(a, 'createdAt')) || 0;
        const bTime = Date.parse(getFirestoreField_(b, 'createdAt')) || 0;
        return aTime - bTime;
      });

      events.forEach(function (eventDoc) {
        if (!canSendEmail_(sendState)) {
          return;
        }

        const eventId = getDocumentId_(eventDoc);
        const eventPath = eventsPath + '/' + encodeURIComponent(eventId);
        const statePath = userDocumentPath_(
          uid,
          'loginNotificationState/' + encodeURIComponent(eventId)
        );
        const eventState = fields_((getDocument_(statePath) || {}).fields || {});

        // The three pre-activation events have suppression markers. A sent event
        // also has a sentAt marker. Remove only the processed event document.
        if (
          eventState.suppressedBeforeActivationAt ||
          eventState.suppressedForWelcomeAt ||
          eventState.sentAt
        ) {
          deleteDocument_(eventPath);
          return;
        }

        const occurredAtValue = getFirestoreField_(eventDoc, 'createdAt');
        const occurredAt = Date.parse(occurredAtValue || '');
        if (!occurredAt) {
          console.error('Skipping sign-in event with an invalid createdAt value: ' + eventId);
          return;
        }

        const localTime = Utilities.formatDate(
          new Date(occurredAt),
          CONFIG.TIME_ZONE,
          'EEE, d MMM yyyy · h:mm a'
        );
        const body =
          'Hello,\n\n' +
          'A sign-in to your Tiny Tasks account was completed.\n\n' +
          'Time: ' + localTime + ' (' + CONFIG.TIME_ZONE + ')\n\n' +
          'If this was you, no action is needed. If you do not recognise this activity, change your account password and review your account security.\n\n' +
          'Open Tiny Tasks: ' + CONFIG.APP_URL + '\n\n' +
          '— Tiny Tasks';

        const sent = sendTrackedEmail_(sendState, {
          statePath: statePath,
          sentField: 'sentAt',
          sendingField: 'sendingAt',
          attemptField: 'attemptId',
          recipient: email,
          subject: 'New sign-in to your Tiny Tasks account',
          body: body
        });

        if (sent) {
          deleteDocument_(eventPath);
        }
      });
    } catch (error) {
      console.error(
        'Sign-in notification processing failed for account ' + getDocumentId_(userDoc) +
        ': ' + safeErrorMessage_(error)
      );
    }
  });
}

/**
 * Uses a Firestore claim marker before sending and a sent marker afterwards.
 * This greatly reduces duplicate messages if an Apps Script execution overlaps
 * or stops unexpectedly. A stale claim can be retried after the configured timeout.
 */
function sendTrackedEmail_(sendState, options) {
  const statePath = options.statePath;
  const sentField = options.sentField;
  const sentValue = options.sentValue;
  const sentAtField = options.sentAtField;
  const sendingField = options.sendingField;
  const attemptField = options.attemptField;

  const currentState = fields_((getDocument_(statePath) || {}).fields || {});
  const alreadySent = sentValue !== undefined
    ? currentState[sentField] === sentValue
    : Boolean(currentState[sentField]);
  if (alreadySent) {
    return true;
  }

  const now = Date.now();
  const inProgressAt = Date.parse(currentState[sendingField] || '');
  const staleAfterMs = CONFIG.EMAIL_CLAIM_STALE_MINUTES * 60 * 1000;

  if (inProgressAt && now - inProgressAt < staleAfterMs) {
    console.log('Email already claimed and still in progress: ' + sentField);
    return false;
  }

  if (!canSendEmail_(sendState)) {
    return false;
  }

  const attemptId = Utilities.getUuid();
  patchDocumentFields_(statePath, {
    [sendingField]: { timestampValue: new Date(now).toISOString() },
    [attemptField]: { stringValue: attemptId }
  });

  if (typeof options.preSendCheck === 'function') {
    let eligible = false;
    try {
      // Re-read live profile/task state immediately before sending. In particular,
      // a task completed after the initial collection scan must not receive this email.
      eligible = options.preSendCheck() === true;
    } catch (error) {
      console.error(
        'Reminder eligibility could not be rechecked for ' + sentField +
        '; email was not sent: ' + safeErrorMessage_(error)
      );
    }

    if (!eligible) {
      patchDocumentFields_(statePath, {
        [sendingField]: { nullValue: null },
        [attemptField]: { nullValue: null }
      });
      console.log('Email skipped because the latest reminder eligibility check failed: ' + sentField);
      return false;
    }
  }

  let accepted;
  try {
    accepted = sendEmail_(sendState, options.recipient, options.subject, options.body);
  } catch (error) {
    // Delivery can be ambiguous if the provider accepted the message but the
    // response was interrupted. Keep the claim until it becomes stale to avoid
    // immediately sending a duplicate.
    console.error(
      'Email send result is uncertain for ' + sentField +
      '; claim retained for duplicate protection: ' + safeErrorMessage_(error)
    );
    return false;
  }

  if (!accepted) {
    patchDocumentFields_(statePath, {
      [sendingField]: { nullValue: null },
      [attemptField]: { nullValue: null }
    });
    return false;
  }

  try {
    const sentValues = {};
    if (sentValue !== undefined) {
      sentValues[sentField] = { stringValue: sentValue };
      if (sentAtField) {
        sentValues[sentAtField] = { timestampValue: new Date().toISOString() };
      }
    } else {
      sentValues[sentField] = { timestampValue: new Date().toISOString() };
    }
    sentValues[sendingField] = { nullValue: null };
    sentValues[attemptField] = { nullValue: null };
    patchDocumentFields_(statePath, sentValues);
    return true;
  } catch (error) {
    // Keep the claim in place. If the message was accepted but the sent marker
    // could not be saved, the stale-claim timeout prevents an immediate resend.
    console.error(
      'Email was accepted but its Firestore sent marker could not be saved. ' +
      'The claim is retained to reduce duplicate delivery: ' + safeErrorMessage_(error)
    );
    return false;
  }
}

/** Suppresses only the first login event associated with a new account's welcome email. */
function suppressInitialLoginEvent_(uid, registrationStatePath) {
  const eventsPath = userDocumentPath_(uid, 'loginEvents');
  const events = listDocuments_(eventsPath).sort(function (a, b) {
    const aTime = Date.parse(getFirestoreField_(a, 'createdAt')) || 0;
    const bTime = Date.parse(getFirestoreField_(b, 'createdAt')) || 0;
    return aTime - bTime;
  });

  if (events.length) {
    const firstEvent = events[0];
    const eventId = getDocumentId_(firstEvent);
    const statePath = userDocumentPath_(
      uid,
      'loginNotificationState/' + encodeURIComponent(eventId)
    );

    patchDocumentFields_(statePath, {
      suppressedForWelcomeAt: { timestampValue: new Date().toISOString() }
    });
    deleteDocument_(eventsPath + '/' + encodeURIComponent(eventId));
  }

  patchDocumentFields_(registrationStatePath, {
    initialLoginSuppressionDoneAt: { timestampValue: new Date().toISOString() }
  });
}

/**
 * Re-reads the account and task immediately before a reminder email is sent.
 * A completion, deletion, due-time change, priority change, or opt-out made
 * after the initial scan suppresses the pending email.
 */
function isTaskReminderStillEligibleForSend_(uid, taskId, expectedScheduleKey, expectedRecipient) {
  const latestUser = getDocument_('users/' + encodeURIComponent(uid));
  if (!latestUser) {
    return false;
  }

  const profile = fields_(latestUser.fields || {});
  if (
    CONFIG.REQUIRE_EXPLICIT_REMINDER_OPT_IN &&
    (profile.emailRemindersEnabled !== true || !profile.emailRemindersConsentAt)
  ) {
    return false;
  }
  if (profile.emailVerified === false) {
    return false;
  }

  const currentEmail = String(profile.email || '').trim();
  if (
    !isValidEmailAddress_(currentEmail) ||
    currentEmail.toLowerCase() !== String(expectedRecipient || '').trim().toLowerCase()
  ) {
    return false;
  }

  const latestTask = getDocument_(
    userDocumentPath_(uid, 'tasks/' + encodeURIComponent(taskId))
  );
  if (!latestTask) {
    return false;
  }

  const task = fields_(latestTask.fields || {});
  if (
    task.priority !== 'very-important' ||
    task.completed === true ||
    !task.dueDate
  ) {
    return false;
  }

  const dueTime = task.dueTime || '09:00';
  if (String(task.dueDate) + 'T' + dueTime !== expectedScheduleKey) {
    return false;
  }

  const dueAt = parseTaskDueAt_(task.dueDate, dueTime);
  return Boolean(dueAt && dueAt.getTime() > Date.now());
}

/**
 * Sends task reminder emails only when the user explicitly enabled the
 * email reminder preference. Local operating-system reminders are separate.
 */
function sendTinyTasksTaskReminders_(sendState, users) {
  const now = Date.now();
  users.forEach(function (userDoc) {
    try {
      if (!canSendEmail_(sendState)) {
        return;
      }

      const uid = getDocumentId_(userDoc);
      const profile = fields_(userDoc.fields || {});

      if (
        CONFIG.REQUIRE_EXPLICIT_REMINDER_OPT_IN &&
        (profile.emailRemindersEnabled !== true || !profile.emailRemindersConsentAt)
      ) {
        return;
      }
      if (profile.emailVerified === false) {
        return;
      }

      const email = String(profile.email || '').trim();
      if (!isValidEmailAddress_(email)) {
        return;
      }

      const tasks = listDocuments_(userDocumentPath_(uid, 'tasks'));
      tasks.forEach(function (taskDoc) {
        if (!canSendEmail_(sendState)) {
          return;
        }

        const task = fields_(taskDoc.fields || {});
        if (
          task.priority !== 'very-important' ||
          task.completed === true ||
          !task.dueDate
        ) {
          return;
        }

        const dueTime = task.dueTime || '09:00';
        const dueAt = parseTaskDueAt_(task.dueDate, dueTime);
        if (!dueAt) {
          return;
        }

        const remainingMs = dueAt.getTime() - now;
        if (remainingMs <= 0) {
          return;
        }

        const taskId = getDocumentId_(taskDoc);
        const reminderStatePath = userDocumentPath_(
          uid,
          'reminderState/' + encodeURIComponent(taskId)
        );
        const reminderState = getDocument_(reminderStatePath);
        const stateFields = fields_((reminderState || {}).fields || {});
        const scheduleKey = String(task.dueDate) + 'T' + dueTime;
        const title = String(task.title || 'Very Important task').slice(0, 160);
        const dueLabel = Utilities.formatDate(
          dueAt,
          CONFIG.TIME_ZONE,
          'EEE, d MMM yyyy · h:mm a'
        );
        const taskLink =
          CONFIG.APP_URL.replace(/\/$/, '') + '/app?task=' + encodeURIComponent(taskId);

        CONFIG.REMINDER_MILESTONES.forEach(function (milestone) {
          if (!canSendEmail_(sendState)) {
            return;
          }

          const targetMs = milestone.minutesBefore * 60 * 1000;
          const fieldKey = milestone.stateField;

          if (stateFields[fieldKey] === scheduleKey) {
            return;
          }
          // Most milestones retain a ten-minute tolerance. The 5-minute and
          // 1-minute milestones use tighter windows and a one-minute trigger.
          const milestoneGraceMs =
            (milestone.graceMinutes || CONFIG.REMINDER_GRACE_MINUTES) * 60 * 1000;
          if (remainingMs > targetMs || remainingMs <= targetMs - milestoneGraceMs) {
            return;
          }

          const subject =
            'Tiny Tasks reminder: ' + title + ' · due in ' + milestone.label;
          const body =
            'Hello,\n\n' +
            'Your Very Important task is due in ' + milestone.label + '.\n\n' +
            'Task: ' + title + '\n' +
            'Due: ' + dueLabel + ' (' + CONFIG.TIME_ZONE + ')\n\n' +
            'Open Tiny Tasks to review or complete it:\n' + taskLink + '\n\n' +
            '— Tiny Tasks';

          const sent = sendTrackedEmail_(sendState, {
            statePath: reminderStatePath,
            sentField: fieldKey,
            sentValue: scheduleKey,
            sentAtField: fieldKey + 'At',
            sendingField: fieldKey + 'SendingAt',
            attemptField: fieldKey + 'AttemptId',
            recipient: email,
            subject: subject,
            body: body,
            preSendCheck: function () {
              return isTaskReminderStillEligibleForSend_(
                uid,
                taskId,
                scheduleKey,
                email
              );
            }
          });

          if (sent) {
            stateFields[fieldKey] = scheduleKey;
          }
        });
      });
    } catch (error) {
      console.error(
        'Task reminder processing failed for account ' + getDocumentId_(userDoc) +
        ': ' + safeErrorMessage_(error)
      );
    }
  });
}

/** Parses a local date/time strictly in the configured timezone. */
function parseTaskDueAt_(dateValue, timeValue) {
  const dueDate = String(dateValue || '');
  const dueTime = String(timeValue || '');

  if (!/^\d{4}-\d{2}-\d{2}$/.test(dueDate)) {
    return null;
  }
  if (!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(dueTime)) {
    return null;
  }

  try {
    const parsed = Utilities.parseDate(
      dueDate + ' ' + dueTime,
      CONFIG.TIME_ZONE,
      'yyyy-MM-dd HH:mm'
    );
    const normalized = Utilities.formatDate(
      parsed,
      CONFIG.TIME_ZONE,
      'yyyy-MM-dd HH:mm'
    );
    return normalized === dueDate + ' ' + dueTime ? parsed : null;
  } catch (error) {
    return null;
  }
}

/** Returns a document ID from a Firestore REST document resource. */
function getDocumentId_(document) {
  const name = String(document && document.name || '');
  const parts = name.split('/');
  const id = parts[parts.length - 1];
  if (!id) {
    throw new Error('A Firestore document response did not include a document ID.');
  }
  return id;
}

/** Builds a users/{uid}/{relativePath} Firestore document or collection path. */
function userDocumentPath_(uid, relativePath) {
  const safeUid = encodeURIComponent(String(uid || ''));
  const safeRelativePath = String(relativePath || '').replace(/^\/+/, '');
  if (!safeUid || !safeRelativePath) {
    throw new Error('A user document path requires both a user ID and a relative path.');
  }
  return 'users/' + safeUid + '/' + safeRelativePath;
}

/** Reads one typed field value from a Firestore REST document. */
function getFirestoreField_(document, fieldName) {
  const field = document && document.fields && document.fields[fieldName];
  if (!field) {
    return null;
  }
  if (Object.prototype.hasOwnProperty.call(field, 'stringValue')) return field.stringValue;
  if (Object.prototype.hasOwnProperty.call(field, 'timestampValue')) return field.timestampValue;
  if (Object.prototype.hasOwnProperty.call(field, 'booleanValue')) return field.booleanValue;
  if (Object.prototype.hasOwnProperty.call(field, 'integerValue')) return Number(field.integerValue);
  if (Object.prototype.hasOwnProperty.call(field, 'doubleValue')) return Number(field.doubleValue);
  if (Object.prototype.hasOwnProperty.call(field, 'nullValue')) return null;
  return null;
}

/** Lists a Firestore collection, following all page tokens. */
function listDocuments_(relativePath) {
  const path = String(relativePath || '').replace(/^\/+/, '');
  if (!path || path.indexOf('..') !== -1) {
    throw new Error('Invalid Firestore collection path.');
  }

  const root =
    'https://firestore.googleapis.com/v1/projects/' +
    encodeURIComponent(CONFIG.PROJECT_ID) +
    '/databases/(default)/documents/' + path;

  let url = root + '?pageSize=' + CONFIG.PAGE_SIZE;
  const result = [];

  while (url) {
    const response = UrlFetchApp.fetch(url, {
      headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() },
      muteHttpExceptions: true
    });

    if (response.getResponseCode() !== 200) {
      throw new Error(
        'Firestore list failed (' + response.getResponseCode() + '): ' +
        response.getContentText().slice(0, 1000)
      );
    }

    const data = JSON.parse(response.getContentText());
    if (Array.isArray(data.documents)) {
      result.push.apply(result, data.documents);
    }

    url = data.nextPageToken
      ? root + '?pageSize=' + CONFIG.PAGE_SIZE +
        '&pageToken=' + encodeURIComponent(data.nextPageToken)
      : null;
  }

  return result;
}

/** Gets one Firestore document. Returns null for a missing document. */
function getDocument_(documentPath) {
  const path = String(documentPath || '').replace(/^\/+/, '');
  if (!path || path.indexOf('..') !== -1) {
    throw new Error('Invalid Firestore document path.');
  }

  const url =
    'https://firestore.googleapis.com/v1/projects/' +
    encodeURIComponent(CONFIG.PROJECT_ID) +
    '/databases/(default)/documents/' + path;

  const response = UrlFetchApp.fetch(url, {
    headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() },
    muteHttpExceptions: true
  });

  if (response.getResponseCode() === 404) {
    return null;
  }
  if (response.getResponseCode() !== 200) {
    throw new Error(
      'Firestore read failed (' + response.getResponseCode() + '): ' +
      response.getContentText().slice(0, 1000)
    );
  }

  return JSON.parse(response.getContentText());
}

/** Creates or updates only the supplied top-level Firestore fields. */
function patchDocumentFields_(documentPath, values) {
  const path = String(documentPath || '').replace(/^\/+/, '');
  const keys = Object.keys(values || {});

  if (!path || path.indexOf('..') !== -1 || !keys.length) {
    throw new Error('A valid document path and at least one field are required.');
  }

  const masks = keys.map(function (key) {
    return 'updateMask.fieldPaths=' + encodeURIComponent(key);
  }).join('&');

  const url =
    'https://firestore.googleapis.com/v1/projects/' +
    encodeURIComponent(CONFIG.PROJECT_ID) +
    '/databases/(default)/documents/' + path + '?' + masks;

  const response = UrlFetchApp.fetch(url, {
    method: 'patch',
    contentType: 'application/json',
    headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() },
    payload: JSON.stringify({ fields: values }),
    muteHttpExceptions: true
  });

  if (response.getResponseCode() < 200 || response.getResponseCode() >= 300) {
    throw new Error(
      'Could not update Firestore document (' + response.getResponseCode() + '): ' +
      response.getContentText().slice(0, 1000)
    );
  }
}

/** Deletes only a processed login-event document. */
function deleteDocument_(documentPath) {
  const path = String(documentPath || '').replace(/^\/+/, '');
  if (!path || path.indexOf('..') !== -1) {
    throw new Error('Invalid Firestore document path for deletion.');
  }

  const url =
    'https://firestore.googleapis.com/v1/projects/' +
    encodeURIComponent(CONFIG.PROJECT_ID) +
    '/databases/(default)/documents/' + path;

  const response = UrlFetchApp.fetch(url, {
    method: 'delete',
    headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() },
    muteHttpExceptions: true
  });

  if (
    response.getResponseCode() !== 200 &&
    response.getResponseCode() !== 204 &&
    response.getResponseCode() !== 404
  ) {
    throw new Error(
      'Could not remove processed login event (' + response.getResponseCode() + '): ' +
      response.getContentText().slice(0, 1000)
    );
  }
}

/** Converts common Firestore REST scalar types to ordinary JavaScript values. */
function fields_(firestoreFields) {
  const out = {};
  const source = firestoreFields || {};

  Object.keys(source).forEach(function (key) {
    const value = source[key] || {};

    if (Object.prototype.hasOwnProperty.call(value, 'stringValue')) {
      out[key] = value.stringValue;
    } else if (Object.prototype.hasOwnProperty.call(value, 'booleanValue')) {
      out[key] = value.booleanValue;
    } else if (Object.prototype.hasOwnProperty.call(value, 'timestampValue')) {
      out[key] = value.timestampValue;
    } else if (Object.prototype.hasOwnProperty.call(value, 'integerValue')) {
      out[key] = Number(value.integerValue);
    } else if (Object.prototype.hasOwnProperty.call(value, 'doubleValue')) {
      out[key] = Number(value.doubleValue);
    } else if (Object.prototype.hasOwnProperty.call(value, 'nullValue')) {
      out[key] = null;
    }
  });

  return out;
}

/** Sends a single manual test email to the official Tiny Tasks mailbox. */
function sendTinyTasksTestEmail() {
  assertOfficialTinyTasksAccount_();

  const sendState = {
    sent: 0,
    quotaAtStart: MailApp.getRemainingDailyQuota(),
    quotaAtLastCheck: MailApp.getRemainingDailyQuota()
  };

  const sent = sendEmail_(
    sendState,
    OFFICIAL_TINY_TASKS_EMAIL,
    'Tiny Tasks email delivery test',
    'This is a test email from the Tiny Tasks notification service.\n\n' +
    'Sender account: ' + OFFICIAL_TINY_TASKS_EMAIL + '\n' +
    'If you received this message, Apps Script email sending is authorized.\n\n' +
    '— Tiny Tasks'
  );

  if (!sent) {
    throw new Error(
      'The test email was not sent because the per-run cap or daily email quota reserve was reached.'
    );
  }

  console.log('Tiny Tasks test email accepted by MailApp.');
  console.log('Recipient: ' + OFFICIAL_TINY_TASKS_EMAIL);
  console.log('Sender account: ' + assertOfficialTinyTasksAccount_());
  console.log('Remaining daily email quota: ' + MailApp.getRemainingDailyQuota());
}

/** Verifies the executing identity and read-only access to the production users collection. */
function testTinyTasksFirestoreAccess() {
  assertOfficialTinyTasksAccount_();
  const users = listDocuments_('users');
  console.log('Executing Google account: ' + OFFICIAL_TINY_TASKS_EMAIL);
  console.log('Firestore access OK. User profile documents visible: ' + users.length);
  console.log('Remaining email recipient quota: ' + MailApp.getRemainingDailyQuota());
}

/** Verifies the Apps Script execution identity without sending email or changing Firestore. */
function testTinyTasksSenderIdentity() {
  const account = assertOfficialTinyTasksAccount_();
  console.log('Tiny Tasks sender account verified: ' + account);
  console.log('All project email must be sent through this account.');
}

/** Read-only diagnostic: counts pending sign-in event documents and suppression markers. */
function inspectTinyTasksPendingSignInEvents() {
  assertOfficialTinyTasksAccount_();

  const users = listDocuments_('users');
  let total = 0;
  let alreadySuppressed = 0;
  let alreadySent = 0;
  let waitingForProcessing = 0;

  users.forEach(function (userDoc) {
    const uid = getDocumentId_(userDoc);
    const eventsPath = userDocumentPath_(uid, 'loginEvents');
    const events = listDocuments_(eventsPath);

    events.forEach(function (eventDoc) {
      total += 1;
      const eventId = getDocumentId_(eventDoc);
      const statePath = userDocumentPath_(
        uid,
        'loginNotificationState/' + encodeURIComponent(eventId)
      );
      const state = fields_((getDocument_(statePath) || {}).fields || {});

      if (state.suppressedBeforeActivationAt || state.suppressedForWelcomeAt) {
        alreadySuppressed += 1;
      } else if (state.sentAt) {
        alreadySent += 1;
      } else {
        waitingForProcessing += 1;
      }
    });

    console.log('Sign-in event documents for account ' + uid + ': ' + events.length);
  });

  console.log('TOTAL SIGN-IN EVENT DOCUMENTS: ' + total);
  console.log('Already suppressed: ' + alreadySuppressed);
  console.log('Already sent: ' + alreadySent);
  console.log('Waiting for processing: ' + waitingForProcessing);
}

/**
 * One-time pre-activation operation.
 * Adds suppression markers to old events so the first live scheduler run will
 * remove them without sending emails. Existing markers are preserved.
 */
function suppressPendingSignInEventsBeforeActivation() {
  assertOfficialTinyTasksAccount_();

  const properties = PropertiesService.getScriptProperties();
  if (properties.getProperty(SCRIPT_PROPERTY_KEYS.SUPPRESSION_COMPLETE_AT)) {
    console.log('Pre-activation sign-in suppression was already completed; no changes made.');
    return;
  }

  const activeSchedulerTriggers = ScriptApp.getProjectTriggers().filter(function (trigger) {
    return trigger.getHandlerFunction() === 'sendTinyTasksDueReminders';
  });
  if (activeSchedulerTriggers.length) {
    throw new Error(
      'Remove the Tiny Tasks scheduler trigger before running pre-activation suppression.'
    );
  }

  const users = listDocuments_('users');
  const now = new Date().toISOString();
  let newlySuppressed = 0;
  let alreadyHandled = 0;

  users.forEach(function (userDoc) {
    const uid = getDocumentId_(userDoc);
    const eventsPath = userDocumentPath_(uid, 'loginEvents');
    const events = listDocuments_(eventsPath);

    events.forEach(function (eventDoc) {
      const eventId = getDocumentId_(eventDoc);
      const statePath = userDocumentPath_(
        uid,
        'loginNotificationState/' + encodeURIComponent(eventId)
      );
      const currentState = fields_((getDocument_(statePath) || {}).fields || {});

      if (
        currentState.suppressedBeforeActivationAt ||
        currentState.suppressedForWelcomeAt ||
        currentState.sentAt
      ) {
        alreadyHandled += 1;
        return;
      }

      patchDocumentFields_(statePath, {
        suppressedBeforeActivationAt: { timestampValue: now }
      });
      newlySuppressed += 1;
    });
  });

  properties.setProperty(SCRIPT_PROPERTY_KEYS.SUPPRESSION_COMPLETE_AT, now);
  console.log('Old sign-in events newly suppressed: ' + newlySuppressed);
  console.log('Events already marked as handled: ' + alreadyHandled);
  console.log('No emails were sent and no task/profile documents were deleted.');
}

/** Readiness check before the scheduler is installed. No email is sent. */
function checkTinyTasksAutomationReadiness() {
  assertOfficialTinyTasksAccount_();

  const properties = PropertiesService.getScriptProperties();
  const triggers = ScriptApp.getProjectTriggers().filter(function (trigger) {
    return trigger.getHandlerFunction() === 'sendTinyTasksDueReminders';
  });

  console.log('Official account: ' + OFFICIAL_TINY_TASKS_EMAIL);
  console.log('Admin notification recipient: ' + CONFIG.ADMIN_EMAIL);
  console.log(
    'Old sign-in suppression complete: ' +
    Boolean(properties.getProperty(SCRIPT_PROPERTY_KEYS.SUPPRESSION_COMPLETE_AT))
  );
  console.log(
    'Existing-user baseline complete: ' +
    Boolean(properties.getProperty(SCRIPT_PROPERTY_KEYS.BASELINE_AT))
  );
  console.log('Scheduler triggers installed: ' + triggers.length);
  console.log('Task reminder emails require explicit opt-in: ' +
    CONFIG.REQUIRE_EXPLICIT_REMINDER_OPT_IN);
}
