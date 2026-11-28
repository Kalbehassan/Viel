# Viel feature and deployment notes

This document records the features present on the feature branch and the configuration required before enabling optional hosted services. Do not put credentials in source control.

## Search experience

The results page includes All, Images, Videos, Short videos, Maps, News, Shopping, and Books shortcuts. Category links use public provider search URLs; image/video/news/shopping searches are not fetched by a first-party API and may leave Veil for the provider. The All results list continues to use the existing DuckDuckGo and Wikipedia backends, with source filtering and title sorting. Search provider pages opened in Veil are still subject to the relay's safe-fetch and HTML sanitization limitations; they are not equivalent to a native media viewer.

## Guest/session mode and browser data

Tabs, navigation history, and session metrics are held in React memory and are not written to a server database. They therefore reset on reload. Bookmarks currently use in-memory state as well. This is a guest-like, session-only default, not an account system or a guarantee that hosting/network logs do not exist. Deployers should publish an appropriate privacy notice and configure infrastructure log retention separately.

## BigQuery analytics

BigQuery is not enabled by this application yet. Enable it only with an explicit privacy policy and user notice: search queries and URLs can be sensitive. A production integration should send coarse, minimized events (for example event type, timestamp, and latency bucket) from the server, never embed service-account keys in the browser, and avoid storing query text or visited URLs by default. Use Application Default Credentials or the hosting platform's workload identity, a dedicated least-privilege service account, a restricted dataset, a retention policy, and a budget/quota alert. The frontend must never receive BigQuery credentials.

## Public deployment

The project can be hosted as a public web application by deploying the Node server and building the Vite frontend (`npm run build`, then `npm start`). Public availability is distinct from repository access: a public repository does not automatically publish a running app. The relay endpoints make outbound requests on behalf of visitors, so apply provider-compliant rate limits, monitoring, abuse controls, and a clear acceptable-use/privacy policy before exposing a shared instance to the internet. Do not loosen the SSRF protections to make arbitrary internal URLs reachable.

## Validation

Run `npm run lint` and `npm run build` in the project environment before deployment. This GitHub file update did not execute those commands.
