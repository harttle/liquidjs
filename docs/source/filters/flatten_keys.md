---
title: flatten_keys
---

{% since %}v10.32.0{% endsince %}

Flatten a nested object into one whose keys are the dotted paths to its leaves. Arrays, `null`, empty objects and values that are not plain objects are leaves, and a value that is not a plain object is returned as it is. For the following `obj` object:

```javascript
const obj = {
  session: { user_agents: ['curl'], source_ips: ['10.0.0.1'] }
}
```

Input
```liquid
{{ obj | flatten_keys | json }}
```

Output
```text
{"session.user_agents":["curl"],"session.source_ips":["10.0.0.1"]}
```

## Edge cases

- If a key such as `a.b` sits next to a nested `a: { b }`, both flatten to `a.b`, and only the last one in key order is kept.
- A cyclic reference is kept as a leaf instead of being followed.
