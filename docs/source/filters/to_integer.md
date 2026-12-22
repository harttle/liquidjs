---
title: to_integer
---

{% since %}v10.13.0{% endsince %}

Convert values to integers. Numeric fractions are truncated toward zero. Strings are read up to the end of the leading integer, or return `0` if they have no integer prefix. Booleans become `1` for `true` and `0` for `false`.

Input
```liquid
{{ "123" | to_integer | json }}
```

Output
```text
123
```
