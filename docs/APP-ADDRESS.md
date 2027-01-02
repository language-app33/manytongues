# The app at its own address

Since 0.972 the website can be at www.manytongues.co and the app at
app.manytongues.co, both from the same server. Until the last step below,
nothing changes: everything stays at www.

**First,** open the app on each device where you are signed in, while
online, so that everything you practiced is sent. Know how you will sign in
again: your email, or your sign-in key.

1. **Add the address in Railway.** Open the live app's service, then
   *Settings* → *Public Networking* → *+ Custom Domain*, and type
   `app.manytongues.co`. Leave www as it is. Railway shows two records, a
   CNAME and a TXT. (The Hobby plan allows two addresses for a service.)
2. **Add both records in GoDaddy**, in the DNS page of manytongues.co,
   exactly as Railway shows them. Change none of the records already there.
3. **Wait for the green check mark** beside the address in Railway.
4. **Open app.manytongues.co.** It should show ManyTongues. If it doesn't,
   stop here: nothing has changed for anybody yet.
5. **Switch it on.** In the same service, *Variables*: add `APP_ADDRESS`
   with the value `https://app.manytongues.co`, and deploy.

Then manytongues.co shows the website and app.manytongues.co the app. Sign in
there, put the app on the phone again from there and remove the old icon, and
turn reminders on again. Old links go on working.

**To undo it,** delete `APP_ADDRESS` and deploy. What was practiced at the
new address is in the account, as long as it was sent.

Beta stays at one address. To split it as well, do the same with
`app.` in front of beta's address.
