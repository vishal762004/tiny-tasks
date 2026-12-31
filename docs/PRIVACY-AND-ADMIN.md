# User counts and privacy in Firebase

## See how many accounts have registered
1. Open Firebase Console and select **Tiny Tasks Production**.
2. Open **Authentication → Users**.
3. The Users table lists registered accounts. This is a registered-account count, not a live count of people currently online. The table may show email addresses, provider, account creation, and last sign-in metadata.

## See overall website usage without inspecting tasks
The project has a Measurement ID in its environment configuration, but the current frontend does not initialize the Firebase Analytics SDK. Therefore, do not assume Analytics reports are collecting website visits yet. To use aggregate active-user and engagement reports, the Analytics SDK and the Google Analytics property must both be configured and tested. Those reports are estimates/metrics, not a guaranteed real-time count of signed-in sessions. Analytics collection must respect applicable consent and privacy requirements.

## Passwords
Firebase Authentication does not show users' plain-text passwords. Never ask users to share passwords and never attempt to retrieve them. Firebase handles credential verification.

## Other users' tasks
The client Firestore Security Rules in `firestore.rules` allow a signed-in, verified user to read and write only their own `users/{uid}` data. The app does not provide an admin task browser. Do not add one if the goal is to keep task contents private.

Important: a Firebase project owner or sufficiently privileged Google Cloud IAM administrator can still access project data through administrative tools or the database console. Firestore Security Rules protect client requests; they do not prevent trusted project administrators from accessing the underlying project. Give project access only to people who need it, use least-privilege IAM roles, and enable strong account security for project administrators.

## Current simultaneous signed-in users
Firebase Authentication's Users table is not a live concurrent-session counter. An exact current-session count requires additional session telemetry or a trusted backend design. Do not treat total registered accounts or Analytics active users as the number of people logged in right now.
