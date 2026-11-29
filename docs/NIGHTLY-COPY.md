# The nightly copy off the server

Since 0.774 the server copies everything it stores, once a night at 03:10
UTC, to object storage at Hetzner (the owner's choice, November 2026), and
keeps thirty nights. The copy is locked with a passphrase before it
leaves, so Hetzner holds only unreadable bytes. Super admin → Backup says
when the last copy was made, or why the last attempt failed.

It does nothing until it is set up. The steps below are done once.

## Setting it up

1. **Make the bucket.** In the Hetzner Cloud console
   (console.hetzner.cloud), open a project (or make one), then
   *Object Storage* → *Create Bucket*. Choose a location (Falkenstein is
   `fsn1`), give it a name such as `manytongues-nightly`, and leave it
   **private**.
2. **Make a key for it.** In the same project: *Security* → *S3
   credentials* → *Generate credentials*. Copy the **access key** and the
   **secret key**; the secret is shown only once.
3. **Choose a passphrase.** A long one, for example five or six random
   words. **Keep it somewhere other than the server and Railway**: a
   password manager, or written down and put away. Without it no copy can
   be opened, by anyone, and that is the point; but it also means a lost
   passphrase is a lost set of copies.
4. **Give the server the five settings.** In Railway, open the service,
   then *Variables*, and add:

   | name | value |
   |---|---|
   | `BACKUP_S3_ENDPOINT` | `https://fsn1.your-objectstorage.com` (the location you chose) |
   | `BACKUP_S3_BUCKET` | the bucket's name |
   | `BACKUP_S3_ACCESS_KEY` | the access key |
   | `BACKUP_S3_SECRET_KEY` | the secret key |
   | `BACKUP_PASSPHRASE` | the passphrase |

   Optional: `BACKUP_KEEP_NIGHTS` (30 unless set), and `BACKUP_S3_REGION`
   if the endpoint does not start with the location.
5. **Check it.** Railway restarts the service with the new settings. Its
   log says `nightly copy: to https://…, at 03:10 UTC, 30 nights kept`, and
   about ten minutes later `nightly copy: nightly/<date>.mtbak, … files`.
   Super admin → Backup then says when it was made.

## Putting a copy back

On any computer with Node 22 and this repository:

```bash
# Which nights are there
BACKUP_S3_ENDPOINT=… BACKUP_S3_BUCKET=… BACKUP_S3_ACCESS_KEY=… BACKUP_S3_SECRET_KEY=… \
  node scripts/nightly-restore.mjs --list

# One night, into an empty folder
BACKUP_PASSPHRASE=… BACKUP_S3_ENDPOINT=… BACKUP_S3_BUCKET=… BACKUP_S3_ACCESS_KEY=… BACKUP_S3_SECRET_KEY=… \
  node scripts/nightly-restore.mjs --night 2026-11-29 ./restored

# Or a copy already downloaded
BACKUP_PASSPHRASE=… node scripts/nightly-restore.mjs copy.mtbak ./restored
```

The folder it fills is a whole data folder, exactly as the server keeps
one. Put it onto a fresh volume (or point `DATA_DIR` at it) and start the
server. It refuses a folder that is not empty, a wrong passphrase and a
copy that is damaged or cut short, before writing anything.

## What it holds and what it does not

Every stored file: accounts, spaces, courses, modules, cards, recordings,
pictures, number systems, reports, feedback, and everyone's practice. Not
the one copy kept behind each document on the server's own disk, nor a
write left half-done by a crash.

It does not replace Super admin's own Back up, which makes a file of the
app's own kind: that is what moves a site or a space, or puts back part of
one into a running site.
