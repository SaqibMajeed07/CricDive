# CricDive

Cricket publication built with Next.js, React, TypeScript and Microsoft SQL Server. Includes role-based publishing, live-data integration, schedules, news, videos, password recovery and dynamic SEO metadata.

## Setup

1. Install a supported Node.js LTS runtime. This version was built locally with Node.js 22.
2. Run `npm ci`.
3. Create a SQL Server database and run `database/schema.sql` against it. Configure a restricted application database user.
4. Copy `.env.production.example` to `.env.local` and enter your database, cricket API and SMTP settings privately.
5. For local development, set `SITE_URL=http://localhost:3000` and `INDEXING_ENABLED=false`.
6. For a fresh database only, run `npm run bootstrap`. It generates administrator credentials in private `LOCAL-ACCESS.txt`. Existing users are preserved. Change the initial password after login.
7. Run `npm run dev`, or `npm run build` followed by `npm run start:hosting`.

Never commit `.env.local`, database backups, administrator credentials or uploaded user media.

## MyASP.NET deployment

This repository contains source; uploading it alone does not start the website.

- Configure the host's supported Node.js runtime and install dependencies with `npm ci` (including development dependencies for the build).
- Create the hosted SQL Server database and apply the schema, or migrate the existing database to preserve content and accounts.
- Supply secrets privately through hosting environment configuration or a protected `.env.local` file.
- Set `SITE_URL` to the actual website URL. Keep `INDEXING_ENABLED=false` on the temporary trial address; use HTTPS and enable indexing when launching the final domain.
- Run `npm run build`. Set the application startup file to `server.js`; it reads the host-provided `PORT`, including an IIS named pipe.
- The included `web.config` uses iisnode and URL Rewrite. Confirm compatibility with the host's generated configuration before replacing any existing rules.
- Ensure `public/uploads` is persistent and writable. User uploads and database content are not stored in this Git repository.
- Verify login, scores, uploaded media and an actual password-reset email after deployment. Confirm private files return 404.

## Data and maintenance

Configure a CricketData API key for actual fixtures and scores. Default current-score caching is 30 minutes with a daily request budget; detailed coverage depends on the provider plan. Launch articles created by bootstrap are introductory editorial content.

AdSense account verification and ads.txt are included. Ad delivery requires the appropriate account approval, ad configuration and consent setup. No ranking or revenue guarantee is implied.

Maintain database/media backups and keep Node.js and dependencies updated. Original artwork licensing is in `public/ASSET-LICENSE.txt`.
