# Deploy FitRelay on Render

**Recommendation** — one paid Render Node web service with a persistent disk. The current app uses one SQLite file and process-local sessions, so keep it to one instance. No service has been created.

Budget about **US$7.25 per month** if the dashboard offers the $7/month 0.5 CPU, 512 MB instance and 1 GB of SSD at $0.25/GB per month. Confirm the actual disk size, billing plan and total before creating anything. Taxes, bandwidth and Sarvam usage can add cost. Free web services cannot attach a persistent disk. [Pricing](https://render.com/pricing) · [Persistent disk documentation](https://render.com/docs/disks)

## Before deployment

1. Verify the image permissions in the README. Run npm test with Node 24. Review git status and the staged diff. Include public/motion.js and public/motion.css. Exclude .env, all SQLite files, private data and personal demo media.
2. After explicit approval, commit and push the reviewed code to the GitHub branch you intend to deploy. The hosted app starts with a separate, empty database. Do not put your local database in GitHub.
3. In the Render dashboard choose **New → Web Service** and connect that GitHub repository and branch. Choose the Node runtime, a nearby region, one paid 512 MB instance and an empty root directory setting. Use **npm test** as the build command and **npm start** as the start command. The app has no npm dependencies. Turn **Auto-Deploy** off. [Web services](https://render.com/docs/web-services) · [Deploy controls](https://render.com/docs/deploys)
4. In advanced settings attach a persistent disk mounted at **/var/data**. Select 1 GB if available. Only files underneath the mount persist. The build and pre-deploy steps cannot access it.
5. Enter these service environment variables. Do not upload your development .env file.

| Name | Value |
| --- | --- |
| NODE_VERSION | 24.24.0 |
| HOST | 0.0.0.0 |
| SQLITE_PATH | /var/data/fitrelay.sqlite |
| SIGNUPS_PER_MINUTE | 6 |
| SARVAM_DAILY_USER_LIMIT | 40 |
| SARVAM_DAILY_TOTAL_LIMIT | 250 |
| SARVAM_API_KEY | Enter privately in the dashboard, or omit for manual mode |

Render supplies PORT and RENDER_EXTERNAL_URL. Leave PUBLIC_ORIGIN unset for the default onrender.com address. If using a custom domain, set PUBLIC_ORIGIN to its exact HTTPS origin with no path. Use only that address to access the app. The server validates POST origins and adds Secure to session cookies in HTTPS mode. Render terminates TLS. [Node version](https://render.com/docs/node-version) · [Environment variables](https://render.com/docs/environment-variables) · [HTTPS and ports](https://render.com/docs/web-services)

6. Set the health check path to **/**. Confirm the price and deployment approval before clicking **Create Web Service**. Check the build output and open the assigned HTTPS URL.
7. Test signup, manual save and logout with a disposable account. Restart the service, sign in again and verify the entry persists. Check the cookie flags in browser developer tools. Verify microphone permissions and run the voice sheet. Only after the live check, add the verified URL to the README.

## Limits and operation

- The defaults are 6 signup attempts in a rolling minute across the service and 15 combined login/signup attempts per minute. They are process-local. A busy public demo can exhaust them.
- Each account can make 12 provider calls in a rolling minute. The service has a separate 25 AI-action limit per minute. Daily budgets use midnight IST and persist in the sarvam_usage table. The app reserves a call before dispatch, including failed provider requests, embedding, translation and speech calls. Zero disables the corresponding allowance.
- These are request counts. A single action can consume multiple calls and call costs vary. Check Sarvam billing independently.
- Before moving or replacing a database, stop writes and make a private consistent SQLite backup. Do not overwrite an existing disk to test a deployment.
- Live hosting, reverse proxy operation, persistent disk recovery and production billing remain unverified until deployment.
