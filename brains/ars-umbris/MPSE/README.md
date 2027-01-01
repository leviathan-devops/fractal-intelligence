---
type: 'au.engine.readme::au-engine'
tldr: 'The MPSE canon corpus — KB-00..03, the injection prompt, the JESL IR math spec, the HIK mpse sources, the Paragon math sources. The sole knowledge source of the MPSE graph.'
---

# Repo Overview

The MPSE corpus under `corpus/`: the doctrine (KB-MPSE-00/01/02/03 + injection
prompt + LASME head), the JESL IR extension math spec, the HIK mpse/*.ts sources +
nodes + fixture + workflow, the Paragon src/math/*.ts sources. The typed cards live
alongside this README as `mpse-*.md` files; `sources/` holds one hub per source file.

## What this is

The canon the MPSE bible was distilled from. The au engine indexes it as a typed
graph; the daemon serves it; agents read doctrine here, never from memory.

## How to use this

Query the socket. Author new doctrine as corpus files + typed cards; never let agents
paraphrase law — quote file:line from here.

## How to extend this

Drop new canon files under `corpus/`; add type-defs under `type/` when a file class
deserves structure; add a `sources/<key>.md` hub per new source. Git is the history.
