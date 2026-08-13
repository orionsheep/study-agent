# Secrets Policy

Never write real API keys to the repository.

Required:

- `.env.example` only contains placeholders;
- `.gitignore` ignores `.env`, `.env.*`, provider credential files, local database volumes;
- secret scan runs in validation;
- all provider clients read env variables;
- RUN_REPORT must say whether credentials were present without printing values.

Previously pasted keys must be considered compromised and rotated by the user.
