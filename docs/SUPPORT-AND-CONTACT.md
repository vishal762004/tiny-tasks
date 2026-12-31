# Tiny Tasks — About and Help & Contact

## Public placement

The public homepage includes `About` and `Help & Contact` sections after the existing `How it works` section. The top navigation and footer link to both sections. The existing hero, feature cards, account actions and dashboard are preserved.

## Signed-in access

The workspace header includes an icon-only Circle Help control. Its accessible name and tooltip are `Help & Contact`; it opens the public homepage at the Help & Contact section. The control uses the existing workspace button styling.

## About copy

Tiny Tasks is a thoughtful place to organise everyday responsibilities. Keep your tasks together, set due dates and priorities, and see completed work add up. The idea is simple: make planning feel calmer and more manageable, one small step at a time.

The section describes only features present in the current website and does not claim that the future Android or Windows apps are already available.

## Published contact details

- Email: `tinytasks.notifications@gmail.com`
- Phone: `+91 76578 81959`

The public contact area includes `mailto:` and `tel:` links.

## Support form behaviour and privacy

The support form offers these topics: general question, report a problem, account or sign-in help, feature suggestion, and privacy concern. The sender's name is optional; a valid reply email, topic and message are required. Signed-in users have their account email prefilled, but can change it.

In this first implementation, the form validates the input and prepares a message in the visitor's own email application. The visitor must review and press Send. The website does not claim that the request has been sent, does not save the message to Firestore, and does not collect passwords, one-time codes or verification links. If no mail application is configured, the public email and phone links remain available.

A server-backed support inbox with automatic delivery confirmation would require a separately reviewed endpoint and abuse controls. It is not silently added to the existing production email scheduler or Firestore rules.
