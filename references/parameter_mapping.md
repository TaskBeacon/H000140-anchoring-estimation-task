# Parameter Mapping
## Mapping Table
| Parameter ID | Config Path | Implemented Value | Source Paper ID | Evidence (quote/figure/table) | Decision Type | Notes |
|---|---|---|---|---|---|---|
| mechanism | task.conditions | high_anchor,low_anchor,baseline | TK1974 | pp1128-1129 comparative then absolute judgment | adapted | Baseline and new quantities added |
| assignment | task.item_ids |9 once; subject_id modulo3 cyclic arms | design | No exact specification | inferred | Balance lists and analyse within item across participants |
| order | task.overall_seed |140031+numeric subject ID | design | No exact specification | inferred | Standard BlockUnit shuffle |
| timings | timing | .5/10/30/5/5/.5 seconds | design | Not reported | inferred | fixation/comparison/estimate/confidence/knowledge/saved |
| anchors | task.items.*.low/high | item_sources.md | design | Not reported | inferred | Unvalidated pilot anchors |
| facts | task.items.*.truth | NASA source values | NASA | item_sources.md | adapted | Original Chinese question wording |
| response | task keys | f/j;return;1-4;1-3 | design | Comparative plus absolute response required | adapted | Post-ratings exploratory |
| font | stimuli |SimHei, pixel layout | design | Localization | inferred | Chinese adaptation |
