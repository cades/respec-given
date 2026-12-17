<div align="center">
  <img src="https://raw.githubusercontent.com/cades/respec-given/master/doc/logo.png" width="200" height="200" alt="respec-given logo"/>
</div>

# respec-given

[rspec-given](https://github.com/jimweirich/rspec-given) in JavaScript: write tests with `Given`, `When` and `Then`.

| Package | For |
| --- | --- |
| [respec-given](packages/mocha) | [mocha](https://mochajs.org/) |
| [respec-given-lab](packages/lab) | [lab](https://hapi.dev/module/lab/) |
| [respec-given-core](packages/core) | building an adapter for another test framework |

See [CHANGELOG.md](CHANGELOG.md) when you upgrade from 1.x.

## Development

    npm install
    npm test            # build, check types, run the tests of every package
    npm run test:e2e    # install the packed packages in fresh projects and run them there

The behavior that all adapters share is tested by [specs](specs), which every adapter runs.

## Release

The packages share one version. Update it in all three `package.json` files, as well as the version of `respec-given-core` that the other two depend on, then:

    npm ci && npm test && npm run test:e2e
    npm publish --workspaces
