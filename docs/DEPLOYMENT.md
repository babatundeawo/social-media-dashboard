# Deployment

## How it works

You never build the site on your computer. When you push to the `main` branch, **GitHub Actions** runs the workflow in `.github/workflows/deploy.yml`:

1. Checks the four Firebase secrets exist, and stops with a clear message if one is missing.
2. Installs the tools, runs the code checks and the unit tests.
3. Builds the site, then checks the result (manifest, icons, service worker, paths).
4. Publishes it to **GitHub Pages** at https://babatundeawo.github.io/social-media-dashboard/

Settings that must be in place once: **Settings > Pages > Source: GitHub Actions** (see `SETUP_GUIDE.md`).

## Update text, images or code

**From GitHub Desktop** (recommended)

1. Open the repository in GitHub Desktop and choose **Fetch origin**.
2. Change the files in File Explorer. Save them.
3. Back in GitHub Desktop the changed files appear on the left. Type a short summary such as `Update dashboard text`.
4. Click **Commit to main**, then **Push origin**.
5. Open the repository's **Actions** tab and wait for the green tick (about 2 minutes).

**From the GitHub website**

1. Open the file in the repository, click the pencil icon, edit, then click **Commit changes** and **Commit changes** again.
2. Watch the **Actions** tab.

## Check a deployment

1. Open the **Actions** tab. The top row is the latest run.
2. A yellow circle means running, a **green tick** means published, a **red cross** means it failed.
3. Click the run, then the job called **build**. Click any red step to see its message. The message is written in plain words for the common problems (for example a missing secret).
4. The green **deploy** job shows the live address.

If the page still shows the old version, close the app and reopen it: the app asks "A new version of Pulse is ready" with a **Refresh** button.

## Roll back

If a change breaks the site:

1. Open the repository on GitHub and click **Commits** (or **Pull requests > Closed** if you used a pull request).
2. Open the commit or merged pull request you want to undo and click **Revert**. GitHub creates a new pull request.
3. Click **Create pull request**, then **Merge pull request**, then **Confirm merge**.
4. The deploy workflow runs again and publishes the previous version.

Another way: **Actions**, open an older run with a green tick, click **Re-run all jobs**.

## Safer way to make big changes

1. In GitHub Desktop click **Current Branch > New Branch**, name it for example `change/new-colours`.
2. Make and commit the changes, click **Publish branch**, then **Create Pull Request**.
3. The **Check pull request** workflow runs. When it is green, open the run, scroll to **Artifacts** and download `built-site` if you want to inspect the built files.
4. GitHub Pages has no built-in preview of pull requests. When satisfied, click **Merge pull request** and the site goes live. If it is not right, roll back as above.

## Custom domain

1. Buy a domain and decide the address, for example `pulse.example.com`.
2. At your domain provider, add a **CNAME** record: name `pulse`, value `babatundeawo.github.io`.
3. In the repository open **Settings > Pages > Custom domain**, type the address, click **Save**, and tick **Enforce HTTPS** when it becomes available.
4. In **Settings > Secrets and variables > Actions > Variables**, click **New repository variable**: name `VITE_BASE`, value `/`. This tells the build the site now lives at the root.
5. In the Firebase Console add the new domain under **Authentication > Settings > Authorized domains**.
6. Edit `index.html`, `public/robots.txt` and `public/sitemap.xml`: replace `https://babatundeawo.github.io/social-media-dashboard/` with the new address.
7. Push the changes and wait for the green tick.

## Honest limits of this host

- GitHub Pages cannot send HTTP security headers. The Content Security Policy and referrer policy are applied with `<meta>` tags, which cover most protections. The headers `frame-ancestors`, `X-Frame-Options` and HSTS cannot be set here, so do not expect an A grade from header scanners.
- There are no server-side redirects. The app uses `#/` addresses so refreshing any page works.
