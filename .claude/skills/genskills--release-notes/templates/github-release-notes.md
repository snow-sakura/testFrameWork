# <release-title> (<tag>)

> One-line positioning statement: what this release means for the people using the project.

## Highlights

<1-3 sentences naming the headline feature(s) and why they matter. Lead with user value,
not implementation. If there is a single marquee feature, say its name here.>

- **<Headline feature>** - what it lets users do now ([#PR](url))
- **<Second highlight>** - the outcome, in plain language ([#PR](url))

## What's New

- **<Feature name>**: user-facing description of the capability ([#PR](url), thanks @contributor)
- **<Feature name>**: user-facing description of the capability ([#PR](url))

## Improvements

- **Performance**: <what got faster and by how much> ([#PR](url))
- **UX**: <what is smoother / clearer now> ([#PR](url))
- **Reliability**: <what is more robust> ([#PR](url))

## Bug Fixes

- Fixed an issue where <symptom> occurred when <condition> ([#PR](url))
- Fixed a crash on <action> under <circumstance> ([#PR](url))

## Breaking Changes

> WARNING: This release contains breaking changes. Read the upgrade guide before updating.

- **<What changed>**: description of the broken contract and why it changed
  - **Migration**:
    ```diff
    - oldApi(arg1, arg2)
    + newApi({ arg1, arg2, newArg })
    ```
  - Full migration guide: [<link to MIGRATION.md or docs>](url)

## Security

- Fixed [CVE-XXXX-XXXXX]: <description> ([#PR](url)) - <severity>

## Deprecations

- `<old API>` is deprecated and will be removed in <version>. Use `<new API>` instead.

## Dependencies

- Bumped `<package>` from `<old>` to `<new>` (<reason: security / feature / compatibility>)

## Upgrade Guide

```bash
# package manager upgrade command
npm install <package>@<version>
```

1. <step if config / data migration is required>
2. <step>

## Contributors

Thanks to everyone who contributed to this release:

@user1, @user2, @user3

First-time contributors: @newperson1, @newperson2 - welcome!

## Stats

- **<N>** commits from **<N>** contributors
- **<N>** files changed, **<N>** insertions(+), **<N>** deletions(-)

**Full Changelog**: [`<prev-tag>...<tag>`](https://github.com/<owner>/<repo>/compare/<prev-tag>...<tag>)
