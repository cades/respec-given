# Releasing

The packages share one version.

1. Update `version` in the `package.json` of all three packages, and the version of `respec-given-core` that the other two depend on.
2. Give the "Unreleased" section of [CHANGELOG.md](../CHANGELOG.md) that version.
3. Publish:

   ```sh
   npm ci && npm test && npm run test:e2e
   npm publish --workspaces
   ```

The README of a package on npm only changes with a release.
