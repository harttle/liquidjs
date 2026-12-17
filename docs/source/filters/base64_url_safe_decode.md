---
title: base64_url_safe_decode
---

{% since %}vNEXT{% endsince %}

Decodes a string in URL-safe Base64 format back to its original text.

Input that isn't valid Base64 throws an error. Padding is optional. Unlike Shopify/Liquid, whitespace is ignored.

Input
```liquid
{{ "PDw_Pz8-Pg==" | base64_url_safe_decode }}
```

Output
```text
<<???>>
```
