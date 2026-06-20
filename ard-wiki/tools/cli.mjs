#!/usr/bin/env node
// ard-wiki/tools/cli.mjs — thin CLI over core.mjs. Prints pretty JSON to stdout.
// Usage:
//   node cli.mjs search "<query>" [--k N]
//   node cli.mjs get <id> [--anchor <slug>]
import { searchArdWiki, getArdWikiPage } from "./core.mjs";

function parseFlags(args) {
  const flags = {};
  const positional = [];
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === "--k") flags.k = args[++i];
    else if (a === "--anchor") flags.anchor = args[++i];
    else positional.push(a);
  }
  return { flags, positional };
}

function print(obj) {
  process.stdout.write(JSON.stringify(obj, null, 2) + "\n");
}

async function main(argv) {
  const [cmd, ...rest] = argv;
  const { flags, positional } = parseFlags(rest);

  if (cmd === "search") {
    const query = positional.join(" ");
    if (!query) {
      process.stderr.write('Usage: node cli.mjs search "<query>" [--k N]\n');
      return 2;
    }
    print(await searchArdWiki(query, { k: flags.k }));
    return 0;
  }

  if (cmd === "get") {
    const id = positional[0];
    if (!id) {
      process.stderr.write("Usage: node cli.mjs get <id> [--anchor <slug>]\n");
      return 2;
    }
    const out = getArdWikiPage(id, { anchor: flags.anchor });
    print(out);
    return out && out.error ? 1 : 0;
  }

  process.stderr.write("Usage: node cli.mjs <search|get> ...\n");
  return 2;
}

main(process.argv.slice(2))
  .then((code) => process.exit(code))
  .catch((e) => {
    process.stderr.write(String(e?.stack || e) + "\n");
    process.exit(1);
  });
