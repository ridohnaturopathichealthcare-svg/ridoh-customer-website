# Google booking setup

The assessment pilot uses its local fake calendar and email previews. The Google booking preflight is separate from the pilot and the existing intake receipt and staff notification integrations. It performs read-only identity and calendar checks after exchanging an OAuth refresh token. It has no booking or sending command.

| Mode | Authorized Google account | Calendar | Invitation recipients |
| --- | --- | --- | --- |
| Simulation (default) | None | Local fixture | Preview only |
| Staging | `ridohhealthcare.ads@gmail.com` | Dedicated secondary test calendar owned by that account | Staging account or RIDOH office inbox, fictional appointment only |
| Production | `ridohnaturopathichealthcare@gmail.com` | Its primary calendar or an explicitly configured calendar it data-owns | Booking recipient, with the office account as sender and reply address |

## Private Google sign-in

1. In Google Cloud, use separate OAuth web clients for staging and production. Enable Calendar API and Gmail API, and register `https://developers.google.com/oauthplayground` as an authorized redirect URI on each client. For a staging consent app in Testing, add `ridohhealthcare.ads@gmail.com` as its test user. In Google Calendar, record the dedicated staging calendar's exact **Calendar ID** from **Settings and sharing → Integrate calendar**.
2. In a private browser window, open [Google OAuth 2.0 Playground](https://developers.google.com/oauthplayground/). Open the gear menu, select **Use your own OAuth credentials**, enter the **staging** OAuth client credentials privately, and select **Offline** access. In **Step 1**, enter these scopes and click **Authorize APIs**.

   ```text
   openid email https://www.googleapis.com/auth/calendar.calendarlist.readonly https://www.googleapis.com/auth/calendar.events.owned https://www.googleapis.com/auth/gmail.send
   ```

3. At **Choose an account**, select **ridohhealthcare.ads@gmail.com** for staging and approve the scopes. Back in the Playground, click **Exchange authorization code for tokens** in **Step 2**. Save the **Refresh token** to the staging secret store. Repeat separately with the production OAuth client and **ridohnaturopathichealthcare@gmail.com** only when production authorization is approved. Use separate browser sessions to keep the accounts distinct.

## Server environment

Set credentials in the selected environment's private secret store. The CLI consumes the process environment and never loads an env file. Keep the two credential sets in their respective deployment contexts.

| Setting | Staging name | Production name |
| --- | --- | --- |
| Mode | `RIDOH_GOOGLE_BOOKING_MODE=staging` | `RIDOH_GOOGLE_BOOKING_MODE=production` |
| Calendar ID | `RIDOH_BOOKING_STAGING_CALENDAR_ID` | `RIDOH_BOOKING_PRODUCTION_CALENDAR_ID` |
| OAuth client ID | `RIDOH_BOOKING_STAGING_CLIENT_ID` | `RIDOH_BOOKING_PRODUCTION_CLIENT_ID` |
| OAuth client secret | `RIDOH_BOOKING_STAGING_CLIENT_SECRET` | `RIDOH_BOOKING_PRODUCTION_CLIENT_SECRET` |
| OAuth refresh token | `RIDOH_BOOKING_STAGING_REFRESH_TOKEN` | `RIDOH_BOOKING_PRODUCTION_REFRESH_TOKEN` |

Omit the mode or set it to `simulation` to skip Google entirely. With private configuration loaded and read-only Google checks authorized, run `node tests/check-google-booking.cjs` using Node.js 26. The preflight verifies the email on the same Google grant used to look up the exact calendar, requires the booking and Gmail send scopes, and checks the calendar's data owner. Calendar manager access alone is insufficient. The preflight reports a generic failure if Google refuses the grant or lookup.

Keep assessment briefs behind the CRM's role-based access controls. Before enabling provider writes, wrap each booking and send operation with `withVerifiedGoogleBooking`. Use the grant and calendar ID supplied to the callback for Calendar writes. Send invitations and confirmations through the verified Gmail mailbox with the supplied From and Reply-To addresses. Verify the actual delivered sender and reply routing in staging before enabling any automatic Calendar guest notifications. Include scheduling fields only. Keep briefs, assessment fields, attachments, and CRM links in the CRM.
