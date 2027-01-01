---
type: 'mpse-mechanism'
slug: 'strict-parse-boundary'
kind: 'gate'
quote: 'parseMathExpr refuses empty/trailing via Effect; limits 256/10000.'
source: 'corpus/hik/mpse/parser.ts:284-303'
mechanics: 'Empty source (287) and empty-after-tokenization (290) refuse distinctly; trailing tokens refuse with position+value (293-296).'
links: '[[hik-parser]] [[depth-domain-limits]]'
---
# strict-parse-boundary

parseMathExpr refuses empty/trailing via Effect; limits 256/10000.

Empty source (287) and empty-after-tokenization (290) refuse distinctly; trailing tokens refuse with position+value (293-296).

Links: [[hik-parser]] [[depth-domain-limits]]
