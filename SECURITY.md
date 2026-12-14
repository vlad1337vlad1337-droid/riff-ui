# Security

## Report a concern

If GitHub offers **Report a vulnerability** on the repository’s Security tab, use that private channel. Otherwise, open an issue asking a maintainer for a private reporting channel. Keep the public request free of sensitive details.

In the private report, include the affected file and revision, the platform, a minimal reproduction with synthetic data, and the impact you observed. Omit credentials, session tokens and personal information. If a secret has already been exposed, revoke it through its provider.

## Integrate safely

The examples use local state. Confirmation buttons report user intent. Your application is responsible for authenticating users, authorizing operations and verifying payment results. Keep credentials and bot secrets on your server.

Review local modifications when copying an updated component. A copy in your application changes only when you update it.
