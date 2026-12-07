# Working on Counterpart

`README.md` explains how to run, test and organise the code.

## Figma is required

The design lives in the [Counterpart Figma file](https://www.figma.com/design/mEZY3Lw81M4LoEaHYtHRYm): components and tokens on the "Concert Hall · Design Kit" page, screens on "Final Design".

You need the Figma MCP server, with edit access to that file. Before any visual change, check that its tools are available. If they aren't, stop and ask the user to install or reconnect it. In Claude Code:

```sh
claude plugin install figma@claude-plugins-official
```

then sign in through `/mcp`. Other tools can connect to `https://mcp.figma.com/mcp`.

## Always keep Figma and the code in sync, both ways

This covers components, text, states and screens. A change to any of them is finished only when Figma and the code match, so do it without being asked and before committing.

- **Changed in code:** update Figma in the same piece of work, then check the screens that use it.
- **Changed in Figma:** update the component, its CSS and its story to match.
- **They already differ:** ask the user which is right. Don't overwrite either one.

When you do this:

- Look for an existing component in both places before making a new one. Extend it if it's close.
- Use the same names for components, variants and states, such as `Play button` with `Surface=Backing` and `<PlayButton surface="backing">`.
- Edit the main component in the design kit, not copies on the screens. Keep colours, spacing and radii linked to variables.
- Change tokens in Figma, export them to `src/design-system/tokens/figma-tokens.json`, then run `npm run tokens`. Never edit `tokens.css`.
- Say in your summary what you changed in Figma and what still differs.

## Code

- Pages go in `src/app/pages`, logic in `src/core`, and reusable interface parts in `src/design-system`. `src/core` never imports from `src/app`.
- Fix what Biome reports. If a rule is wrong for one line, use `biome-ignore` with the reason.
- One component per file, in its own folder with its CSS and, where useful, a story.
- All text goes in `src/i18n/en.json`.
- Put unit tests beside the file they cover, using the helpers in `src/test`. Cover new flows and their error states in `e2e`. Before finishing, run `npm run format`, `npm run lint`, `npm run typecheck`, `npm test` and `npm run e2e`.
