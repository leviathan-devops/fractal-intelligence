---
type: 'mpse-mechanism'
slug: 'two-dialect-doctrine'
kind: 'dialect'
quote: 'Dialect-H is parser-only (24 _tag union, 4-op folder, expected-fallback); Dialect-P is full evaluator (kind union, total evalExpr, 6 codes).'
source: 'corpus/hik/mpse/oracle.ts:55-92'
mechanics: 'HIK parses 24 tags via Effect then folds literal/add/mul/sub only; toOracleRule substitutes expected on undefined (line 80). Paragon evalExpr (eval.ts:48-211) is total with six typed codes.'
links: '[[hik-oracle]] [[paragon-eval]] [[expected-fallback]] [[totality]]'
---
# two-dialect-doctrine

Dialect-H is parser-only (24 _tag union, 4-op folder, expected-fallback); Dialect-P is full evaluator (kind union, total evalExpr, 6 codes).

HIK parses 24 tags via Effect then folds literal/add/mul/sub only; toOracleRule substitutes expected on undefined (line 80). Paragon evalExpr (eval.ts:48-211) is total with six typed codes.

Links: [[hik-oracle]] [[paragon-eval]] [[expected-fallback]] [[totality]]
