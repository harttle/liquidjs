---
title: base64_url_safe_encode
---

{% since %}vNEXT{% endsince %}

Encodes a string into URL-safe Base64 format: `-` and `_` take the place of `+` and `/`. Padding is kept.

Input
```liquid
{{ "<<???>>" | base64_url_safe_encode }}
```

Output
```text
PDw_Pz8-Pg==
```
