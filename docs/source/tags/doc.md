---
title: doc
---

{% since %}v10.32.0{% endsince %}

Documents a template, such as the parameters a partial takes. Text inside a `doc` block will not be printed, and any Liquid code within will not be executed. That code doesn't have to be valid, but `doc` blocks can't be nested.

Input
```liquid
{% doc %}
  Renders a greeting.

  @param {string} name - who to greet

  @example
  {% render 'greeting', name: 'Alice' %}
{% enddoc %}
Hello, {{ name | default: 'world' }}!
```

Output
```text
Hello, world!
```
