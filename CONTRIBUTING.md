# Contributing

Thanks for helping keep this set useful across threat intelligence roles.

## Where to edit

| Edit this | To change |
|-----------|-----------|
| `data/bookmarks.json` | Links, folders, and tags |
| `data/roles.json` | Role descriptions and starter kits |
| `data/kinds.json` | The **Use for** labels |
| `src/console.html`, `src/ioc.js` | The console and IOC lookup |
| `templates/`, `docs/TRADECRAFT.md` | Templates and tradecraft reference |

**Do not edit** `cti-bookmarks.html`, `cti-bookmarks-console.html`, `docs/ROLES.md`, or the index in `README.md`. They are generated, and CI fails if they do not match the data.

## Adding a bookmark

Add one line to the closest folder in `data/bookmarks.json`:

```json
{"name": "Example", "url": "https://example.com/", "blurb": "What it is for, in a few words"}
```

A link takes `kind` and `roles` from its folder. Add these only when needed:

| Field | Meaning |
|-------|---------|
| `kind` | Replaces the folder's **Use for** label |
| `roles` | Adds roles to those of the folder |
| `exposure` | `shared` if submissions may be seen by others, `active` if it connects to the target |
| `formerly` | Old URLs for a link that moved, so that people keep their stars |

Then rebuild and test (Python 3.9+ and Node 20+, no packages to install):

```bash
python scripts/build.py
```

```bash
node --test tests/*.test.js
```

## What belongs here

- It helps someone in a listed role do a specific task, and the description says which.
- It is free, or useful without paying. Say so in the description if it needs an account or licence.
- The link goes to the thing described, not a home page or a list that contains it.
- It is not already covered by a better entry.

## Link health

```bash
python scripts/check_links.py
```

This runs weekly in CI. It fails only for pages that are clearly gone (404, 410, or a domain that no longer resolves). Many CTI sites block automated clients, so 403, 429, and timeouts are listed for a person to check. Prefer fixing a moved page to deleting a useful resource.

## Pull requests

- Keep to one concern per PR where practical.
- Say what changed and how you checked it.
- Contributions are licensed under MIT (see `LICENSE`).
