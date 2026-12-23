# Deployment Insights

My learning journey while taking the E-commerce platform from `localhost` to production.

## 1. The biggest lesson: "works on my machine" is not deployment

The app ran perfectly locally, but it could not be deployed as it was. It stored data in a SQLite file (`dev.db`), and serverless platforms like Vercel do not keep local files between requests. Before touching any deployment tool, I had to answer: **where does the data live?**

I compared a Docker + persistent volume approach with Turso (hosted SQLite). I chose Turso because the schema and queries stayed identical and only the Prisma adapter changed. That meant the smallest change to working code and the lowest risk.

**Takeaway:** deployment decisions start with state (database, files, sessions), not with hosting.

## 2. Database migration to Turso

Steps I took:

1. Exported the schema with `prisma migrate diff ... --script`.
2. Wrote a small script to run that SQL on Turso.
3. Wrote another script to copy the seed data, so the live site was not empty.
4. Switched `lib/prisma.ts` to the libSQL adapter, with a fallback to the local file.

Problems I hit:

- **PowerShell encoding:** `>` writes UTF-16 on Windows, which breaks SQL files. I used `Out-File -Encoding utf8` and stripped the BOM in the script.
- **Cost of not understanding:** I lost a lot of time before I understood what each step did. Writing down the "why" of every step (as in this document) fixed that.

## 3. The most confusing bug: `no such table`

After copying the project folder, the server started but every query failed with `no such table: main.User`, even though `prisma migrate deploy` and the seed had succeeded.

What I learned:

- The Prisma CLI and the running Next.js app are two separate programs. Both read `file:./dev.db`, but they can resolve that relative path differently.
- The copied `dev.db` contained a record that the migration was applied, but not the tables, so `migrate deploy` said "No pending migrations".
- Deleting the stale database file and recreating it fixed the CLI side. Making the path absolute in `lib/prisma.ts` (based on `process.cwd()`) fixed the app side.

**Takeaway:** relative paths for databases are fragile. When two tools disagree, check that they are actually looking at the same file.

## 4. CI/CD: what each part does

- **CI** (GitHub Actions) answers: "did this change break anything?" It installs dependencies, generates Prisma Client, and runs lint on every push and pull request.
- **CD** (GitHub Actions + Vercel CLI) answers: "how does a good change reach users?" After CI passes (`needs: ci`), it pulls real environment variables from Vercel, builds the app, and deploys either a preview URL (on PRs) or production (on push to `main`).

The first CI run failed on a lint **error** in a helper script (`require()` import) while three other lint messages were only **warnings**. This showed me why CI is useful: it found a problem that I had never noticed locally, and it separated "must fix" from "nice to fix".

### Refinement after review

In the initial workflow, CI only ran lint and build using placeholder environment variables directly inside `.github/workflows/ci.yml`, and deployments relied solely on Vercel's Git integration. After review feedback, I updated the pipeline to:

1. Remove all plaintext environment values from `.github/workflows/ci.yml` and pull real configuration from Vercel at build time via `vercel pull`.
2. Add explicit CD jobs (`deploy-preview` and `deploy-production`) using the Vercel CLI and GitHub repository secrets (`VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID`).
3. Disable Vercel's duplicate Git auto-deploy in `vercel.json` (`"deploymentEnabled": false`) so every deployment goes strictly through the CI gate first.

Adding automated tests would be the next improvement, since a build that succeeds does not prove the app behaves correctly.

## 5. Environment variables and the origin problem

- Secrets live in Vercel, GitHub Secrets, and local `.env`, never in Git or workflow YAML files.
- Production secrets should be fresh random values, not the simple ones used while developing.
- There is a chicken-and-egg problem: `ALLOWED_ORIGIN` must be the production URL, but the URL is only known after the first deployment. The workflow is: deploy once, copy the URL, update the variable, redeploy. Environment variables only take effect on a **new** deployment.
- I almost accepted Vercel's optional Turso and Postgres integrations. Adding the Turso integration could have created a new empty database and overwritten my variables, so I skipped it.

## 6. Security and access control

- I added standard security headers. Each one blocks a specific class of attack (clickjacking, MIME sniffing, downgrade to HTTP, unwanted browser features).
- I tested role-based access on the live site. A customer saw the "add product" form and got a vague error. The server correctly returned `403`, so the data was protected, but the UI was misleading. Security has two layers: the **server** actually protects data, and the **UI** should only show what the user is allowed to do. I fixed the UI by wrapping the form in the existing `AdminOnly` component.
- I did not implement Content-Security-Policy. It is easy to break a Next.js site with a wrong policy, so the correct way is to start in report-only mode. I documented this as a next step instead of shipping something fragile.

## 7. Monitoring

I added Vercel Analytics and Speed Insights for real-user data, and I rely on Vercel Logs and `app/error.tsx` for errors. The key idea is that monitoring should show problems **before** users report them, and that it should not collect more personal data than needed.

## 8. Preview deployments and rollback

- Opening a pull request triggers the `deploy-preview` job, creating a **preview deployment** with its own URL so changes can be reviewed without touching production. The PR also shows the CI/CD status next to the preview link.
- **Instant Rollback** restores a previous deployment in seconds without rebuilding. That changes how risky a release feels: if recovery is fast, small frequent releases become safe.
- Limitation: preview and production share one database right now. A separate preview database would be safer.

## 9. What I would do differently

1. Decide where the data lives before writing any deployment configuration.
2. Use absolute, explicit paths for local databases from the start.
3. Set up the full CI/CD pipeline (with secrets and no plaintext env values) on day one.
4. Create a separate Turso database for preview deployments.
5. Add automated tests and dependency scanning to the pipeline.
6. Add a Content-Security-Policy in report-only mode first, then enforce it.

## 10. Skills I gained

- Choosing a deployment strategy by trade-offs instead of by default
- Migrating a database to a hosted service without changing application logic
- Building a full CI/CD workflow with GitHub Actions, secrets, and the Vercel CLI
- Reading CI logs and telling errors from warnings
- Managing secrets across local, CI/CD, preview and production
- Using preview deployments and rollbacks as part of a safe release process
- Debugging by checking assumptions (is each tool using the same file?) instead of guessing