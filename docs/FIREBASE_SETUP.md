# Firebase setup (beginner guide)

This guide switches on **sign-in** and **saved data** for Pulse. You will only use the Firebase website and the GitHub website. You never type a command.

## What Firebase is and what you are about to do

Firebase is a free service from Google. Pulse uses two parts of it:

- **Authentication** lets people create an account and sign in.
- **Firestore** is a database where each person's accounts, posts, daily stats and goals are saved.

You will create a Firebase project, switch those two parts on, paste in the security rules, and give GitHub four values so it can build the site with them. The free plan is called **Spark**. You never need to add a bank card.

> A word you will see: a **secret** is a private setting stored safely on GitHub. The Firebase "config" values are not passwords (they only identify your project, and the security rules protect the data), but we still keep them out of the code and inject them while the site is built.

## Limits of the free (Spark) plan

Checked on the official Firebase pages in December 2026. Limits can change, so look at the **Usage** tab in the Firebase Console now and then.

| What | Free allowance |
| --- | --- |
| Firestore stored data | 1 GiB |
| Firestore reads | 50,000 per day |
| Firestore writes | 20,000 per day |
| Firestore deletes | 20,000 per day |
| Firestore data out | 10 GiB per month |
| New sign-ups | 100 per hour from one internet address |
| Verification emails | 1,000 per day |
| Password reset emails | 150 per day |

What this means for Pulse:

- Opening the dashboard reads every post and daily row you saved (up to 1,000 posts and 2,000 daily rows). A big account could use about 3,000 reads each time it is opened, so roughly 15 full loads a day fits in the free reads. Importing 365 days for 4 platforms is about 1,500 writes.
- If a daily limit is reached, Firestore refuses further requests until the quota resets (around midnight Pacific time). Nothing is charged on Spark. Pulse shows "The free daily limit has been reached."
- To use fewer reads: keep fewer old rows, and import only the date range you need.

## Step 1. Create the project

1. Open https://console.firebase.google.com and sign in with your Google account.
2. Click **Create a project** (or **Add project**).
3. Type a name, for example `pulse-dashboard`. Click **Continue**.
4. If asked about Google Analytics, switch it **off** and click **Create project**.
5. Wait for "Your new project is ready", then click **Continue**.

You should now see the project's home page ("Project Overview").

## Step 2. Register the web app and copy the config

1. On the Project Overview page, click the **web icon** that looks like `</>`.
2. App nickname: `Pulse`. Leave **Firebase Hosting** unticked. Click **Register app**.
3. You will see a block of code containing `apiKey`, `authDomain`, `projectId` and `appId`. **Leave this tab open** or copy those four values into a notepad. You need them in step 8.
4. Click **Continue to console**.

If you close the page by mistake: click the gear icon next to **Project Overview**, choose **Project settings**, scroll to **Your apps** and you will see the same values.

## Step 3. Switch on sign-in

1. In the left menu click **Build**, then **Authentication**, then **Get started**.
2. Open the **Sign-in method** tab.
3. Click **Email/Password**. Switch the first toggle **Enable** on. Leave "Email link" off. Click **Save**.
4. Click **Add new provider**, choose **Google**, switch **Enable** on, pick your email as the **Project support email**, click **Save**.

You should see Email/Password and Google both listed as **Enabled**.

## Step 4. Authorise your website address

Firebase only allows sign-in from addresses you list.

1. Still in **Authentication**, open the **Settings** tab, then **Authorized domains**.
2. Click **Add domain**, type `babatundeawo.github.io` (no `https://`, no slash, no repository name) and click **Add**.

You should see `babatundeawo.github.io` in the list. If you later use your own domain, add it here too.

## Step 5. Create the database

1. In the left menu click **Build**, then **Firestore Database**, then **Create database**.
2. Choose the **Standard** edition if asked. Leave the database ID as `(default)`.
3. Pick a location close to your users, for example **europe-west2 (London)**. You cannot change this later. Click **Next**.
4. Choose **Start in production mode**. Click **Create**.

Wait about a minute. You should see an empty Data tab.

## Step 6. Paste and publish the security rules

The rules are what keep each person's data private.

1. In Firestore, open the **Rules** tab.
2. Select everything in the editor (click inside, press `Ctrl + A`) and delete it.
3. Open the file `firebase/firestore.rules` from this project and copy its whole content, **or** copy the text below.
4. Paste it into the editor and click **Publish**.

```
rules_version = '2';

// Pulse security rules. Deny by default: the only thing allowed is a signed-in person
// reading and writing their own data under /users/{their own uid}/...
// Writes also require a verified email address and must match the expected shape and size.
service cloud.firestore {
  match /databases/{database}/documents {

    function signedIn() {
      return request.auth != null;
    }
    function isOwner(uid) {
      return signedIn() && request.auth.uid == uid;
    }
    function canWrite(uid) {
      return isOwner(uid) && request.auth.token.email_verified == true;
    }
    function keysOnly(allowed) {
      return request.resource.data.keys().hasOnly(allowed);
    }
    function keysAll(required) {
      return request.resource.data.keys().hasAll(required);
    }
    function isDate(v) {
      return v is string && v.matches('^[0-9]{4}-[0-9]{2}-[0-9]{2}$');
    }
    function isCount(v) {
      return v is int && v >= 0 && v <= 10000000000;
    }
    function isPlatform(v) {
      return v in ['Instagram', 'Facebook', 'X', 'TikTok', 'LinkedIn', 'YouTube', 'Other'];
    }

    // Connected accounts
    match /users/{uid}/accounts/{id} {
      allow read, delete: if isOwner(uid);
      allow create, update: if canWrite(uid)
        && keysOnly(['platform', 'username', 'followers', 'following', 'createdAt'])
        && keysAll(['platform', 'username', 'followers', 'following', 'createdAt'])
        && isPlatform(request.resource.data.platform)
        && request.resource.data.username is string
        && request.resource.data.username.size() <= 60
        && isCount(request.resource.data.followers)
        && isCount(request.resource.data.following)
        && request.resource.data.createdAt is timestamp;
    }

    // Posts. The id is "p_" plus 8 hex characters so the same row never duplicates.
    match /users/{uid}/posts/{id} {
      allow read, delete: if isOwner(uid);
      allow create, update: if canWrite(uid)
        && id.matches('^p_[0-9a-f]{8}$')
        && keysOnly(['platform', 'date', 'type', 'caption', 'hashtags', 'likes', 'comments', 'shares', 'reach', 'impressions'])
        && keysAll(['platform', 'date', 'type', 'caption', 'hashtags', 'likes', 'comments', 'shares', 'reach', 'impressions'])
        && isPlatform(request.resource.data.platform)
        && isDate(request.resource.data.date)
        && request.resource.data.type in ['Image', 'Video', 'Carousel', 'Text']
        && request.resource.data.caption is string
        && request.resource.data.caption.size() <= 500
        && request.resource.data.hashtags is list
        && request.resource.data.hashtags.size() <= 15
        && isCount(request.resource.data.likes)
        && isCount(request.resource.data.comments)
        && isCount(request.resource.data.shares)
        && isCount(request.resource.data.reach)
        && isCount(request.resource.data.impressions);
    }

    // Daily stats. The id is "<platform>_<date>" so each day exists once per platform.
    match /users/{uid}/daily/{id} {
      allow read, delete: if isOwner(uid);
      allow create, update: if canWrite(uid)
        && keysOnly(['platform', 'date', 'followers', 'following', 'likes', 'comments', 'shares', 'reach', 'impressions'])
        && keysAll(['platform', 'date', 'followers', 'following', 'likes', 'comments', 'shares', 'reach', 'impressions'])
        && isPlatform(request.resource.data.platform)
        && isDate(request.resource.data.date)
        && id == request.resource.data.platform + '_' + request.resource.data.date
        && isCount(request.resource.data.followers)
        && isCount(request.resource.data.following)
        && isCount(request.resource.data.likes)
        && isCount(request.resource.data.comments)
        && isCount(request.resource.data.shares)
        && isCount(request.resource.data.reach)
        && isCount(request.resource.data.impressions);
    }

    // Goals
    match /users/{uid}/goals/{id} {
      allow read, delete: if isOwner(uid);
      allow create, update: if canWrite(uid)
        && keysOnly(['metric', 'target', 'deadline', 'createdAt'])
        && keysAll(['metric', 'target', 'deadline', 'createdAt'])
        && request.resource.data.metric in ['followers', 'engagementRate', 'reach', 'posts']
        && request.resource.data.target is number
        && request.resource.data.target > 0
        && request.resource.data.target <= 10000000000
        && request.resource.data.deadline is string
        && request.resource.data.deadline.size() <= 10
        && request.resource.data.createdAt is timestamp;
    }

    // Everything else is closed.
    match /{document=**} {
      allow read, write: if false;
    }
  }
}
```

You should see "Rules published" with a new time. If the editor shows a red error, you probably missed the first or last line when copying. Select all, delete, and paste again.

What the rules do, in plain words:

- Nobody can read or write anything unless they are signed in.
- A person can only touch documents under their own id.
- Saving requires a **verified email address** (Google accounts count as verified).
- Every saved item must have the expected fields, sizes and number ranges.
- Everything else is closed.

## Step 7. Check your email template (optional)

In **Authentication > Templates** you can change the wording of the verification and password reset emails. The defaults work.

## Step 8. Give GitHub the four values

1. Open your repository on GitHub: https://github.com/babatundeawo/social-media-dashboard
2. Click **Settings** (top row of tabs).
3. In the left menu click **Secrets and variables**, then **Actions**.
4. Click **New repository secret**. Add these four, one at a time. The **Name** must match exactly, and the **Secret** is the value from step 2 (paste it without quote marks):

| Name | Value from step 2 |
| --- | --- |
| `VITE_FIREBASE_API_KEY` | `apiKey` |
| `VITE_FIREBASE_AUTH_DOMAIN` | `authDomain` |
| `VITE_FIREBASE_PROJECT_ID` | `projectId` |
| `VITE_FIREBASE_APP_ID` | `appId` |

5. Click **Add secret** after each one.

You should see all four names listed under **Repository secrets**. GitHub never shows the values again, which is normal. If you make a typo, click the name and choose **Update**.

If a name is missing when the site is built, the build stops with a red cross and a message such as "The secret VITE_FIREBASE_API_KEY is empty or missing". Add it and run the workflow again.

## Step 9. Deploy

If you have already pushed the project: open the **Actions** tab, click **Deploy to GitHub Pages** on the left, click **Run workflow**, then the green **Run workflow** button. If not, push from GitHub Desktop (see `docs/SETUP_GUIDE.md`). Wait for the green tick.

## Step 10. Test everything

1. Open https://babatundeawo.github.io/social-media-dashboard/
2. Click **Create an account**, fill in the form and click **Create account**.
3. You land on the dashboard with sample data and a yellow banner "Verify your email to save data".
4. Open your email, click the link from Firebase (check spam), then back in Pulse click **I have verified**.
5. Go to **Accounts**, add an account, and import the posts template CSV (use the download button, then upload it).
6. In the Firebase Console open **Firestore Database > Data**. You should see `users`, then your id, then `accounts`, `posts` and so on.
7. Sign out, sign in again, and check your data is still there.
8. Open the site on another device or browser and sign in. The same data appears.

## Who is the admin?

Pulse has no admin area. Every person only ever sees their own data, enforced by the rules. You, the owner, can view and delete data in the Firebase Console under **Firestore Database > Data**. Because no admin role exists, nothing needs to be set up and there is no admin password to protect.

## Optional: App Check (extra abuse protection)

App Check makes Firebase accept requests only from your real website. It is optional and takes care. Do it after everything above works.

1. Go to https://www.google.com/recaptcha/admin and create a **reCAPTCHA v3** key for the domain `babatundeawo.github.io`.
2. In the Firebase Console open **App Check > Apps**, choose your web app, pick **reCAPTCHA**, paste the **secret key** and save.
3. On GitHub add a secret named `VITE_FIREBASE_APPCHECK_SITE_KEY` containing the **site key** (the public one), then run the deploy workflow again.
4. Watch **App Check > APIs** for a few days. Only click **Enforce** for Firestore and Authentication when the "verified requests" figure is nearly 100%. Enforcing too early locks real people out.

## Common errors and fixes

| What you see | What it means | Fix |
| --- | --- | --- |
| `auth/unauthorized-domain` or "This website address is not authorised" | The site address is not in Firebase's list | Step 4. Add `babatundeawo.github.io` |
| "The Firebase API key is not valid" (`auth/invalid-api-key`) | A secret has a typo or an extra space | Re-add `VITE_FIREBASE_API_KEY` in step 8 and redeploy |
| "Firestore refused that action" (`permission-denied`) | Email not verified, or rules not published | Verify your email and click **I have verified**. Re-check step 6 |
| "Your browser blocked the Google window" (popup blocked) | The browser stopped the Google sign-in pop-up | Allow pop-ups for the site and try again |
| "The free daily limit has been reached" (quota exceeded) | A daily Spark limit is used up | Wait until tomorrow, or import less data |
| "Verify your email to save data" stays after verifying | Your sign-in has not refreshed | Click **I have verified**, or sign out and in |
| Sign-in buttons are disabled and a yellow note says sign-in is not set up | The site was built without the four secrets | Step 8, then run the workflow again |
| Build fails with "Missing GitHub secret" | A secret name is wrong or empty | Step 8. Names must match exactly |

## Glossary

- **Repository secret**: a private value stored on GitHub, used while the site is built.
- **Authorized domain**: a website address Firebase allows to start a sign-in.
- **Firestore**: the Firebase database.
- **Security rules**: the text that decides who can read or write which data.
- **Spark plan**: Firebase's free plan.
- **Quota**: a daily or monthly allowance.

## What never to share or commit

- Never put a **service account key** (a `.json` file from Project settings > Service accounts) anywhere. Pulse does not need one.
- Never commit a `.env` file. The `.gitignore` file already blocks them.
- Do not post screenshots of your secrets page or of the Firebase config together with rules that are open to everyone. Your rules are not open, so the config alone cannot read anyone's data, but treat it as private anyway.
