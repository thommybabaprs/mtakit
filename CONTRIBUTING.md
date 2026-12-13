# Contributing

Thanks for helping. Bug reports, false-positive reports and pull requests are all welcome.

## Setup

```sh
git clone https://github.com/thommybabaprs/mtakit
cd mtakit
npm install
npm test        # builds, then runs every test
```

Run the CLI against any folder with `node dist/cli.js check <path>` after `npm run build`.

## Reporting a false positive

Open a "False positive" issue with the smallest `meta.xml` and Lua snippet that reproduces it.
False positives are treated as bugs: a linter people have to argue with gets switched off.

## Changing or adding a rule

1. Add or update the rule in `src/rules.ts` and its logic in `src/check.ts`.
2. Add a case to `test/fixtures/bad` (it must fire) and make sure `test/fixtures/good` stays clean.
3. Document it in `docs/rules.md` and the table in `README.md`.
4. Add a line under "Unreleased" in `CHANGELOG.md`.

Adding a function to the client-only or server-only lists in `src/functions.ts` needs a link to
its wiki page showing it exists on one side only.

## Pull requests

- Keep each pull request to one change.
- `npm test` must pass on Node 18 or newer.
- No runtime dependencies, please: mtakit runs through `npx` and should start instantly.

## Releases

Maintainers bump the version in `package.json`, move "Unreleased" in the changelog under the new
version, and push a `vX.Y.Z` tag. The release workflow publishes to npm through trusted
publishing, so no npm token is stored in the repository.
