# @lintrules/cli

Install and share lint rules for agentic engineering, from [lintrules.sh](https://lintrules.sh).

```sh
npx @lintrules/cli init
npx @lintrules/cli search react
npx @lintrules/cli add <rule>
```

`init` creates `lint-rules/` and `lintrules.lock`. `add` plants a rule's files in `lint-rules/` and pins its version in the lock. `info` shows what a rule can touch before you plant it.

| Command | What it does |
| --- | --- |
| `init` | Create `lint-rules/` and `lintrules.lock` in this project |
| `add [...refs]` | Install rules from the registry or a local folder |
| `update [...ids]` | Update installed rules to their latest version |
| `remove [...ids]` | Remove installed rules |
| `list` | List installed rules and whether their files changed |
| `search [...words]` | Search the registry for rules |
| `info [ref]` | Show what a registry rule can touch before you plant it |
| `test [...targets]` | Run rules' fixtures on every linter they list |

Install it globally with `npm i -g @lintrules/cli` to get a `lintrules` command. Run any command with `--help` for its options. Set `LINTRULES_REGISTRY_URL` to use another registry.
