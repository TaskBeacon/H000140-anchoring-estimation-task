# Stimulus Mapping
## Mapping Table
| Condition | Stage/Phase | Stimulus IDs | Participant-Facing Content | Source Paper ID | Evidence (quote/figure/table) | Implementation Mode | Asset References | Notes |
|---|---|---|---|---|---|---|---|---|
| `high_anchor` | comparison | question,comparison,comparison_options | Original item question plus high value/unit; lower/higher | TK1974 | comparison sequence pp1128-1129 | psychopy_builtin | config/config.yaml;item_sources.md | New anchors unvalidated |
| `low_anchor` | comparison | question,comparison,comparison_options | Original item question plus low value/unit; lower/higher | TK1974 | comparison sequence pp1128-1129 | psychopy_builtin | config/config.yaml;item_sources.md | Never same item twice/person |
| `baseline` | estimate | question,estimate_label,editor,entry_hint | Original question and blank numeric entry; no anchor/comparison | design | Added control | psychopy_builtin | config/config.yaml | No numeric default |
| high_anchor,low_anchor | estimate | question,estimate_label,editor,entry_hint | Same blank numeric entry with anchor removed | TK1974 | absolute estimate follows comparison | psychopy_builtin | config/config.yaml | No truth feedback |
| high_anchor,low_anchor,baseline | fixation | fixation | Black plus on white | design | Added orientation | psychopy_builtin | config/config.yaml |500ms |
| high_anchor,low_anchor,baseline | confidence,knowledge | confidence,knowledge | Explicit Chinese ordered response categories | design | Added exploratory ratings | psychopy_builtin | config/config.yaml | Post-estimate |
| high_anchor,low_anchor,baseline | saved | saved | Response recorded | design | Added transition | psychopy_builtin | config/config.yaml |500ms |
