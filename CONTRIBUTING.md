# Contributing to DawaSetu

Start with the [demo](README.md#run-locally). A useful first contribution is a report that another person can reproduce using only the sample catalogue.

**Licensing is undecided.** Discuss permission and contribution terms with the maintainer before sending code. Only submit work you have permission to share.

## Choose a task

Check [open issues](https://github.com/samarthpatil99/DawaSetu/issues) and the [roadmap](docs/ROADMAP.md). Comment with your proposed change and how you will test it. Check for work already in progress. For security or privacy concerns, use [private reporting guidance](SECURITY.md).

## Make a change once terms are agreed

Fork the repository on GitHub. Replace YOUR-USERNAME in these commands with your handle.

```sh
git clone https://github.com/YOUR-USERNAME/DawaSetu.git
cd DawaSetu
git switch -c fix/search-spacing
npm ci
npm run dev
```

Use Node.js 24. Work on one user problem at a time. Keep example data fictional. Avoid unrelated formatting. If dependencies change, refresh the npm and Bun lockfiles and explain why.

## Verify your work

- Run `npm run check`. If installation fails, check `node -v` and repeat `npm ci`. Include the first relevant error with private details removed.
- For a logic change, add a regression test under `src/utils/__tests__`.
- For a screen change, try keyboard navigation and a narrow phone layout. Check the no-key demo. Include a cropped screenshot using fictional data.
- Avoid claims about clinical accuracy, live inventory, encryption or regulatory compliance without verification.

Review `git diff`, stage only the intended files, then run these commands using your own branch name and message.

```sh
git diff --cached
git commit -m "Handle repeated spaces in search"
git push -u origin fix/search-spacing
```

Open a pull request against `samarthpatil99/DawaSetu` on `main`. Link the issue, describe what changed and list the checks you actually ran. Respond to review on the same branch. Maintainers may ask for changes or decline duplicates.
