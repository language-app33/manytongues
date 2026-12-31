# Switching email on

Since 0.933 the app can send email: six-digit sign-in codes, and a message
to you when something is failing. It does nothing until it is set up. The
steps below are done once.

1. **Open an account** at resend.com. The free plan is enough to start.
2. **Add your domain.** *Domains* → *Add Domain*. Type
   `mail.manytongues.co`, and choose the region closest to your users.
   Resend advises an address of its own like this one, so that nothing
   about your normal email changes.
3. **Copy the records it shows** to where `manytongues.co` is managed,
   exactly as they are. It is often confirmed within 15 minutes, and can
   take up to three days.
4. **Make a key.** *API Keys* → *Create API Key*, with *Sending access*
   only. It is shown once. Don't send it to anyone or paste it in a chat.
5. **Give it to the app.** In Railway, open the service, then *Variables*.
   Where beta and the live app are separate, do it for beta first.

   | name | value |
   |---|---|
   | `RESEND_API_KEY` | the key |
   | `MAIL_FROM` | `ManyTongues <hello@mail.manytongues.co>` |
   | `ALERT_TO` | the address that should hear when something is failing |

6. **Check it.** The first screen now offers *Sign in by email*. In You →
   Settings, add your own email and type the code you get. If none comes,
   Railway's log says `email not sent`, with the reason's number.

**Leave `OPEN_SIGNUP` alone for now.** Setting it to `on` lets any teacher
open a space, and the privacy page and terms have to be there first.
