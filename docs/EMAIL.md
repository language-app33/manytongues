# Switching email on

The app can send email through Brevo: six-digit sign-in codes, and a
message to you when something is failing or running low, or when somebody
signs up. It does nothing until it is set
up. The steps below are done once. Menu names are Brevo's, as of December
2026.

1. **Open an account** at brevo.com. The free plan sends 300 emails a day,
   and puts "Sent with Brevo" on each. Paid plans can take that off.
2. **Add your domain.** *Settings* → *Senders, Domains, IPs* → *Domains* →
   *Add a domain*. Type `mail.manytongues.co`, an address of its own, so
   that nothing about your normal email changes. Either let Brevo add the
   records, or copy each one it shows to where `manytongues.co` is
   managed. It can take up to two days to be confirmed.
3. **Add the sender.** In the same part of Brevo, under *Senders*, add
   `ManyTongues` with `hello@mail.manytongues.co`.
4. **Make a key.** *Settings* → *SMTP & API* → *API Keys & MCP* →
   *Generate API key*. Choose *no expiration*, or sign-in codes stop on
   the day it ends. It is shown once. Don't send it to anyone or paste it
   in a chat.
5. **Let the app's address change.** *Settings* → *Security* →
   *Authorized IPs*: in the *API keys* row, keep blocking **deactivated**.
   Brevo turns it on by itself after 30 days, and the app's address at
   Railway can change, so emails could stop without warning. **Look again
   after a month.**
6. **Give it to the app.** In Railway, open the service, then *Variables*.
   Where beta and the live app are separate, do it for beta first.

   | name | value |
   |---|---|
   | `BREVO_API_KEY` | the key |
   | `MAIL_FROM` | `ManyTongues <hello@mail.manytongues.co>` |
   | `ALERT_TO` | the address that should hear when something is failing or running low, and when people sign up |

7. **Check it.** The sign-in page now asks for an email first. In You →
   Settings, add your own email and type the code you get. If none comes,
   Railway's log says `email not sent`, with the reason's number.

**Setting this up opens the app to the public.** Once it can send email,
any teacher can open a space. To stop that, now or later, add a variable
`OPEN_SIGNUP` with the value `off`. The live app needs the three variables
above too, with a key of its own.
