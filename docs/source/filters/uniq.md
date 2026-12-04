---
title: uniq
---

{% since %}v1.9.1{% endsince %}

Removes any duplicate elements in an array.

Input
```liquid
{% assign my_array = "ants, bugs, bees, bugs, ants" | split: ", " %}
{{ my_array | uniq | join: ", " }}
```

Output
```text
ants, bugs, bees
```

An optional argument specifies a property of the array's items to compare. The first item with each distinct value of that property is kept.

Input
```liquid
{% assign one_per_type = products | uniq: "type" %}

{% for product in one_per_type %}
- {{ product.title }}
{% endfor %}
```
