# Setup guide: from ZIP to live app

Written for someone who is afraid of making a mistake. Every step says what to click and what you should see. If you do not see it, the line after it tells you what to do.

**The order matters.** The site needs four Firebase values before GitHub can build it, so you will do things in this order:

1. Check the repository (A).
2. Put the files into the repository folder, but do not push yet (B).
3. Switch on GitHub Pages and the security switches (C).
4. Set up Firebase and add the four secrets (D).
5. Commit and push, then watch the deployment (B2, C2).
6. Test on a phone (E), check everything (F).

Words used: a **repository** (repo) is the project folder on GitHub. A **commit** is a saved set of changes. A **push** sends your commits to GitHub. **Actions** is GitHub's built-in robot that builds and publishes the site.

---

## A. GitHub website: check the repository

1. Open https://github.com/babatundeawo/social-media-dashboard
2. Under the repository name you should see the word **Public**. GitHub Pages on the free plan only works for public repositories.
3. If it says **Private**: click **Settings**, scroll to the bottom to **Danger Zone**, click **Change repository visibility**, choose **Make public** and follow the prompts.

You should see an empty repository with a "Quick setup" page. If it already contains files, tell me before continuing.

## B. GitHub Desktop: get the files into the folder

### B1. Clone the repository

1. Open **GitHub Desktop**. If you are not signed in, choose **File > Options > Accounts > Sign in**.
2. Click **File > Clone repository**.
3. Open the **GitHub.com** tab, find `babatundeawo/social-media-dashboard` and click it. If it is missing, click the circular refresh icon.
4. Under **Local path** choose where it will live, for example `C:\Users\YourName\Documents\GitHub\social-media-dashboard`. Click **Clone**.

You should see GitHub Desktop open on the repository with "Your repository is currently empty" or similar. If cloning fails, check you are online and signed in.

### B2. Show hidden items in File Explorer

The ZIP contains a folder named `.github` that Windows may hide.

1. Open **File Explorer**.
2. Click **View** at the top, then **Show**, then tick **Hidden items**. (On Windows 10 tick **Hidden items** on the View tab.)

### B3. Extract the ZIP over the folder

1. In GitHub Desktop click **Repository > Show in Explorer**. Keep that window open.
2. Find the file `social-media-dashboard.zip` that I gave you. Right-click it and choose **Extract All...**.
3. In the box that appears **delete the suggested path**, click **Browse**, choose the repository folder from step 1, and make sure the path ends with `social-media-dashboard` (the cloned folder, not a new folder inside it).
4. Click **Extract**. If Windows asks about replacing files, choose **Replace the files in the destination** (a new repository has nothing to replace).

You should see these directly inside the folder: `.github`, `docs`, `firebase`, `public`, `scripts`, `src`, `test`, `index.html`, `package.json`, `README.md` and more. If you see one more folder level (for example `social-media-dashboard\social-media-dashboard\src`), move everything up one level so `index.html` sits directly in the repository folder.

### B4. Review, but do not push yet

1. Go back to GitHub Desktop. The left side lists all the new files (about 80). Scroll to be sure `.github/workflows/deploy.yml` is in the list.
2. If `.github` is missing: you did not turn on Hidden items, or the ZIP was extracted somewhere else. Redo B2 and B3.

**Stop here.** Do C and D first.

## C. GitHub website: Pages and security switches

### C1. Tell GitHub to publish with Actions

1. Open the repository on GitHub and click **Settings**.
2. In the left menu click **Pages**.
3. Under **Build and deployment**, find **Source** and choose **GitHub Actions** from the drop-down.

You should see the Source box say "GitHub Actions". There is nothing to save. If the Pages menu item is missing, the repository is private: see A.

### C2. Switch on the automatic security helpers

1. Still in **Settings**, click **Advanced Security** (it may be called **Code security and analysis**).
2. Switch on **Dependabot alerts** and **Dependabot security updates**.
3. Switch on **Secret scanning** and **Push protection**.
4. If you see **Code scanning**, the included CodeQL workflow handles it. No action needed.

What they do: Dependabot warns about unsafe packages and opens update requests. Secret scanning and push protection stop a password from being uploaded by accident. If a switch is already on, leave it.

## D. Firebase Console: sign-in and database

Full detail with troubleshooting is in `docs/FIREBASE_SETUP.md` (inside the project). The short version, click by click:

### D1. Create the project

1. Open https://console.firebase.google.com and sign in with Google.
2. Click **Create a project**, name it `pulse-dashboard`, click **Continue**.
3. Turn **Google Analytics off**, click **Create project**, wait, click **Continue**.

You should see "Project Overview".

### D2. Register the web app and copy four values

1. Click the **`</>`** web icon.
2. Nickname `Pulse`. Leave **Firebase Hosting** unticked. Click **Register app**.
3. Copy these four values into Notepad: `apiKey`, `authDomain`, `projectId`, `appId`. Click **Continue to console**.

If you lose them: gear icon > **Project settings** > scroll to **Your apps**.

### D3. Switch on sign-in

1. **Build > Authentication > Get started**.
2. **Sign-in method** tab > **Email/Password** > switch **Enable** on > **Save**.
3. **Add new provider > Google** > **Enable** > choose your support email > **Save**.

### D4. Allow your website address

1. **Authentication > Settings > Authorized domains > Add domain**.
2. Type `babatundeawo.github.io` and click **Add**.

### D5. Create the database

1. **Build > Firestore Database > Create database**.
2. Standard edition, database ID `(default)`, location **europe-west2 (London)**, then **Next**.
3. Choose **Production mode**, click **Create**.

### D6. Publish the security rules

1. Open the **Rules** tab. Click in the editor, press `Ctrl + A`, press `Delete`.
2. Open `firebase/firestore.rules` from the project folder in Notepad, copy everything, and paste it into the editor.
3. Click **Publish**.

You should see "Rules published". Paste the whole file again if you see a red error.

### D7. Add the four secrets on GitHub

1. Open the repository on GitHub > **Settings > Secrets and variables > Actions**.
2. Click **New repository secret** and add these one at a time (name exactly as written, value without quotes):
   - `VITE_FIREBASE_API_KEY` = your `apiKey`
   - `VITE_FIREBASE_AUTH_DOMAIN` = your `authDomain`
   - `VITE_FIREBASE_PROJECT_ID` = your `projectId`
   - `VITE_FIREBASE_APP_ID` = your `appId`
3. Click **Add secret** each time.

You should see four names under **Repository secrets**. Values are never shown again, which is normal.

## B (continued). GitHub Desktop: commit and push

1. In GitHub Desktop, bottom left, **Summary** box: type exactly

```
Add Pulse social media dashboard
```

2. Click **Commit to main**.
3. Click **Push origin** at the top. (For a brand new repository you push straight to `main`; no pull request is needed.)

You should see "Last fetched just now" and no more pending changes. If GitHub Desktop warns about a secret, stop and tell me: you should never see that with this project.

## C (continued). GitHub website: watch the deployment

1. Open the repository and click the **Actions** tab.
2. Click the top run called **Deploy to GitHub Pages**. A **yellow circle** means running, a **green tick** means success, a **red cross** means a step failed.
3. Wait about 2 to 3 minutes for a green tick. Click the **deploy** job; the live address is shown there.
4. The live address is https://babatundeawo.github.io/social-media-dashboard/

If you see a red cross: click the run, click **build**, click the step with the red mark and read the message. Section G lists the common ones.

**Three optional follow-ups**

- Run history: the Actions tab keeps every deployment, so you can see what changed and when.
- Roll back: see `docs/DEPLOYMENT.md`, "Roll back".
- Pull requests: for later big changes, see `docs/DEPLOYMENT.md`, "Safer way to make big changes".

## E. Install and test on a phone

### Android (Chrome)

1. Open the live address in **Chrome**.
2. Wait a few seconds. Either a banner "Install Pulse" appears, or tap the **three dots menu > Install app** (it may say **Add to Home screen**).
3. Tap **Install**. Pulse appears on your home screen with its own icon.
4. Open it from the home screen: it should fill the screen with no browser bar.

### iPhone or iPad (Safari)

1. Open the live address in **Safari** (other iOS browsers cannot install apps).
2. Tap the **Share** button (a square with an up arrow).
3. Scroll and tap **Add to Home Screen**, then **Add**.

### Test offline

1. Open the app once while online and look around so it saves itself. A message "Pulse is ready to work offline" appears the first time.
2. Turn on **Airplane mode**.
3. Open Pulse again. It should still open, show a yellow "You are offline" bar, and show the demo or your saved data.

### See an update arrive

When you push a new version, reopen the app. A dark message "A new version of Pulse is ready" appears with a **Refresh** button. Tap it.

## F. Verification checklist

Tick each one on the live site:

- [ ] The login page appears with the Pulse heading and a moving heartbeat line.
- [ ] **Explore the demo** opens the dashboard with the yellow "sample data" notice.
- [ ] Switching the sun/moon icon changes light and dark.
- [ ] Posts: search for `dashboard` and the list shrinks; the page buttons work.
- [ ] Reports: Daily, Weekly, Monthly, Yearly each change the table. **Export CSV** downloads a file.
- [ ] **Create an account** works and a verification email arrives.
- [ ] After verifying, **Accounts > Add account** saves, and the row stays after you refresh.
- [ ] Signing out and in again keeps your data.
- [ ] In the Firebase Console, **Firestore > Data** shows your documents.
- [ ] The app installs on your phone and opens offline.

## G. Troubleshooting: ten likely problems

1. **Blank white page.** Cause: the base path is wrong, usually after changing the repository name. Fix: the repository must be called `social-media-dashboard`, or create a repository variable `VITE_BASE` with the value `/your-repo-name/` (see `docs/DEPLOYMENT.md`) and run the workflow again.
2. **Actions shows a red cross at "Check that the Firebase secrets exist".** Cause: a secret is missing or misspelled. Fix: step D7. Names must match exactly, including capital letters.
3. **Pages is not enabled / "Get Pages site failed".** Cause: the Pages source is not set. Fix: step C1.
4. **The `.github` folder is missing after extracting.** Cause: hidden items were off, or the zip went to the wrong folder. Fix: B2 and B3.
5. **Old version still showing.** Cause: the installed app is using its saved copy. Fix: tap **Refresh** on the update message, or close the app fully and reopen it.
6. **"This website address is not authorised" when signing in.** Cause: step D4 missing. Fix: add `babatundeawo.github.io` to Authorized domains.
7. **Sign-in buttons disabled with a yellow note "Sign-in is not set up".** Cause: the site was built without secrets. Fix: D7, then **Actions > Deploy to GitHub Pages > Run workflow**.
8. **"Verify your email to save data" will not go away.** Cause: the email is not verified, or the app has not noticed. Fix: click the link in your email, then click **I have verified** in the app.
9. **"Firestore refused that action".** Cause: rules not published or email not verified. Fix: D6 and the previous item.
10. **"The free daily limit has been reached".** Cause: a daily Firebase limit. Fix: wait until tomorrow; reduce the data you import.

## H. Everyday updates in five steps

1. In GitHub Desktop click **Fetch origin**.
2. Change the file in File Explorer and save it.
3. In GitHub Desktop type a short summary of what you changed.
4. Click **Commit to main**, then **Push origin**.
5. Open the **Actions** tab and wait for the green tick.
