# Maintainer checklist

## Before inviting code contributions

- Decide on a licence after checking ownership and third-party permissions. Update the README and contribution terms together. Until then, invite feedback and discuss terms before accepting code.
- Enable private vulnerability reporting in repository settings if available. Verify the reporting link in SECURITY.md.
- Check that GitHub Actions runs on a pull request. Consider requiring the project check before merging.
- Pick a few [roadmap tasks](ROADMAP.md) that you can review this week. Confirm each problem, add reproduction steps and define what would resolve it. Use the “good first issue” label for small, well-explained tasks.

## Review a pull request

1. Reproduce the original problem with fictional data. Inspect the diff for secrets, personal information, generated noise and unexpected dependency or workflow changes.
2. Review untrusted code before running it. Use an isolated environment without credentials. Run `npm ci` and `npm run check`.
3. Try the changed flow on a phone-sized screen and with the keyboard. Check the demo without a Maps key. Ask for evidence when a claim affects privacy or health.
4. Explain review decisions. Merge useful changes with attribution intact, link the issue and acknowledge the author.

## Check participation

Run `npm run contributors` with internet access. It reads public closed pull requests, checks merge dates over a rolling 12 months, skips the owner and non-user accounts, and groups links by GitHub account ID. No token is required. GitHub may rate-limit requests.

Review the links manually. Check who is genuinely external, remove automation or duplicate identities and keep one example per person. Deleted accounts may be missing. Direct commits, unmerged work and extra PRs by one person do not increase the distinct author count. The report is an estimate.

For a project application, record the date, public repository URL, verified count, representative changes and evidence of actual use. Explain limitations honestly. Recheck the programme's current criteria before applying.
