import { Liquid } from '../../../src/liquid'
import { Drop } from '../../../src/drop/drop'
import { Scope } from '../../../src/context/scope'
import { Context } from '../../../src/context/context'
import { mock, restore } from '../../stub/mockfs'

describe('tags/for', function () {
  let liquid: Liquid, scope: Scope
  beforeEach(function () {
    liquid = new Liquid()
    liquid.registerTag('throwingTag', {
      render: function () { throw new Error('intended render error') }
    })
    scope = {
      one: 1,
      // eslint-disable-next-line
      strObj: new String(''),
      emptyObj: {},
      nullProtoObj: Object.create(null),
      obj: { foo: 'bar', coo: 'haa' },
      alpha: ['a', 'b', 'c'],
      promiseArray: Promise.resolve(['a', 'b', 'c']),
      emptyArray: []
    }
  })

  it('should support array', async function () {
    const src = '{%for c in alpha%}{{c}}{%endfor%}'
    const html = await liquid.parseAndRender(src, scope)
    return expect(html).toBe('abc')
  })

  it('should support promise of array', async function () {
    const src = '{%for c in promiseArray%}{{c}}{%endfor%}'
    const html = await liquid.parseAndRender(src, scope)
    return expect(html).toBe('abc')
  })

  it('should support object', async function () {
    const src = '{%for item in obj%}{{item[0]}},{{item[1]}}-{%else%}b{%endfor%}'
    const html = await liquid.parseAndRender(src, scope)
    return expect(html).toBe('foo,bar-coo,haa-')
  })
  it('should output forloop', async function () {
    const src = '{%for i in (1..1)%}{{forloop}}{%endfor%}'
    const html = await liquid.parseAndRender(src, scope)
    return expect(html).toBe('{"i":0,"length":1,"name":"i-(1..1)","parentloop":null}')
  })
  it('should output forloop collection name', async function () {
    const src = '{%for c in alpha%}{{forloop.name}}-{{c}}{%endfor%}'
    const html = await liquid.parseAndRender(src, scope)
    return expect(html).toBe('c-alpha-ac-alpha-bc-alpha-c')
  })
  it('should output forloop property accessor name', async function () {
    const src = '{%for c in obj.foo%}{{forloop.name}}-{{c}}{%endfor%}'
    const html = await liquid.parseAndRender(src, scope)
    return expect(html).toBe('c-obj.foo-bar')
  })
  it('should output forloop quoted name', async function () {
    const src = '{%for str in "string"%}{{forloop.name}}-{{str}}{%endfor%}'
    const html = await liquid.parseAndRender(src, scope)
    return expect(html).toBe('str-"string"-string')
  })
  it('should not report undefined variable on null value', async function () {
    const engine = new Liquid({ strictVariables: true })
    const src = '{% assign hello = "hello,world" | split: "," | concat: null %}{% for i in hello %}{{ i }},{% endfor %}'
    const html = await engine.parseAndRender(src, scope)
    return expect(html).toBe('hello,world,')
  })
  describe('illegal', function () {
    it('should reject when for not closed', function () {
      const src = '{%for c in alpha%}{{c}}'
      return expect(liquid.parseAndRender(src, scope))
        .rejects.toThrow(/tag .* not closed/)
    })

    it('should reject when for in not found', function () {
      const src = '{%for c alpha%}{{c}}'
      return expect(liquid.parseAndRender(src, scope))
        .rejects.toThrow('illegal tag: {%for c alpha%}, line:1, col:1')
    })

    it('should throw for additional args', function () {
      const src = "{% for f in foo %} foo {% else foo = 'blah' %} {% endfor %}"
      return expect(liquid.parseAndRender(src, scope))
        .rejects.toThrow(`unexpected "foo = 'blah'", line:1, col:1`)
    })
  })

  describe('else', function () {
    it('should goto else for empty array', async function () {
      const src = '{%for c in emptyArray%}a{%else%}b{%endfor%}'
      const html = await liquid.parseAndRender(src, scope)
      return expect(html).toBe('b')
    })

    it('should treat non-empty string as one single element', async function () {
      const src = '{%for c in "abc"%}x{{c}}{%else%}y{%endfor%}'
      const html = await liquid.parseAndRender(src, scope)
      return expect(html).toBe('xabc')
    })

    it('should goto else for empty string', async function () {
      const src = '{%for c in ""%}a{%else%}b{%endfor%}'
      const html = await liquid.parseAndRender(src, scope)
      return expect(html).toBe('b')
    })

    it('should goto else for empty string object', async function () {
      // it should be false although `new String` is none-conform
      const src = '{%for c in strObj%}a{%else%}b{%endfor%}'
      const html = await liquid.parseAndRender(src, scope)
      return expect(html).toBe('b')
    })

    it('should goto else for empty object', async function () {
      const src = '{%for c in emptyObj%}a{%else%}b{%endfor%}'
      const html = await liquid.parseAndRender(src, scope)
      return expect(html).toBe('b')
    })

    it('should goto else for null-prototyped object', async function () {
      const src = '{%for c in nullProtoObj%}a{%else%}b{%endfor%}'
      const html = await liquid.parseAndRender(src, scope)
      return expect(html).toBe('b')
    })

    it('should goto else when offset skips every item', async function () {
      const src = '{%for c in alpha offset:3%}a{%else%}b{%endfor%}'
      const html = await liquid.parseAndRender(src, scope)
      return expect(html).toBe('b')
    })

    it('should goto else for limit:0', async function () {
      const src = '{%for c in alpha limit:0%}a{%else%}b{%endfor%}'
      const html = await liquid.parseAndRender(src, scope)
      return expect(html).toBe('b')
    })

    it('should goto else when offset:continue has no items left', async function () {
      const src = '{%for c in alpha%}{{c}}{%endfor%}{%for c in alpha offset:continue%}{{c}}{%else%}b{%endfor%}'
      const html = await liquid.parseAndRender(src, scope)
      return expect(html).toBe('abcb')
    })
  })

  it('should support for with forloop', async function () {
    const src = '{%for c in alpha%}' +
            '{{forloop.first}}.{{forloop.index}}.{{forloop.index0}}.' +
            '{{forloop.last}}.{{forloop.length}}.' +
            '{{forloop.rindex}}.{{forloop.rindex0}}' +
            '{{c}}\n' +
            '{%endfor%}'
    const dst = 'true.1.0.false.3.3.2a\n' +
            'false.2.1.false.3.2.1b\n' +
            'false.3.2.true.3.1.0c\n'
    const html = await liquid.parseAndRender(src, scope)
    return expect(html).toBe(dst)
  })
  it('should support forloop.parentloop', async function () {
    const src = '{% for i in (1..2) %}{% for j in (1..2) %}{% for k in (1..2) %}' +
      '{{ forloop.parentloop.parentloop.index }}{{ forloop.parentloop.index }}{{ forloop.index }} ' +
      '{% endfor %}{% endfor %}{% endfor %}'
    const html = await liquid.parseAndRender(src, scope)
    return expect(html).toBe('111 112 121 122 211 212 221 222 ')
  })
  it('should restore forloop.parentloop after an inner loop', async function () {
    const src = '{% for i in (1..2) %}{% for j in (1..1) %}{% endfor %}{{ forloop.parentloop }}{% for k in (1..1) %}{{ forloop.parentloop.index }}{% endfor %}{% endfor %}'
    const html = await liquid.parseAndRender(src, scope)
    return expect(html).toBe('12')
  })
  it('should output nested forloop with its parentloop', async function () {
    const src = '{% for i in (1..1) %}{% for j in (1..1) %}{{ forloop }}{% endfor %}{% endfor %}'
    const html = await liquid.parseAndRender(src, scope)
    return expect(html).toBe('{"i":0,"length":1,"name":"j-(1..1)","parentloop":{"i":0,"length":1,"name":"i-(1..1)","parentloop":null}}')
  })
  it('should restore forloop.parentloop after an error in the loop body', async function () {
    const ctx = new Context(scope)
    await expect(liquid.parseAndRender('{% for i in (1..1) %}{% throwingTag %}{% endfor %}', ctx)).rejects.toThrow('intended render error')
    const html = await liquid.parseAndRender('{% for i in (1..1) %}{{ forloop.parentloop == nil }}{% endfor %}', ctx)
    return expect(html).toBe('true')
  })
  it('should render forloop.parentloop as nil outside nested loops', async function () {
    const engine = new Liquid({ strictVariables: true })
    const src = '{% for i in (1..2) %}{% if forloop.parentloop == nil %}{{ i }}{% endif %}{% endfor %}'
    const html = await engine.parseAndRender(src)
    return expect(html).toBe('12')
  })

  describe('continue', function () {
    afterEach(restore)
    it('should support for with continue', async function () {
      const src = '{% for i in (1..5) %}' +
              '{% if i == 4 %}continue{% continue %}{% endif %}{{i}}' +
              '{% endfor %}'
      const html = await liquid.parseAndRender(src, scope)
      return expect(html).toBe('123continue5')
    })
    it('should output contents before continue', async function () {
      const src = '{% for i in (1..5) %}' +
        '{% if i == 4 %}continue{% continue %}{% endif %}' +
        '{{ i }}' +
        '{% endfor %}'
      const html = await liquid.parseAndRender(src, scope)
      return expect(html).toBe('123continue5')
    })
    it('should skip snippet for rendered continue', async function () {
      mock({
        'snippet.liquid': ' before{% continue %}skipped'
      })
      const src = '{% for i in (1..2) %}' +
        '{% render "snippet.liquid" %}' +
        ' after' +
        '{% endfor %}'
      const html = await liquid.parseAndRender(src, scope)
      return expect(html).toBe(' before after before after')
    })
    it('should skip `for` body for included continue', async function () {
      mock({
        'snippet.liquid': ' before{% continue %}skipped'
      })
      const src = '{% for i in (1..2) %}' +
        '{% include "snippet.liquid" %}' +
        ' after' +
        '{% endfor %}'
      const html = await liquid.parseAndRender(src, scope)
      return expect(html).toBe(' before before')
    })
    it('should continue current forloop only', async () => {
      const src = `
      {%- for i in (1..2) -%}
        i:{{ i }},
        {%- for j in (1..2) -%}
          j:{{ j }},
          {%- continue -%}
          after
        {%- endfor -%}
      {%- endfor -%}`
      const html = await liquid.parseAndRender(src, scope)
      return expect(html).toBe('i:1,j:1,j:2,i:2,j:1,j:2,')
    })
  })
  describe('break', function () {
    it('should support break', async function () {
      const src = '{% for i in (one..5) %}' +
        '{% if i == 4 %}{% break %}{% endif %}' +
        '{{ i }}' +
        '{% endfor %}'
      const html = await liquid.parseAndRender(src, scope)
      return expect(html).toBe('123')
    })
    it('should output contents before break', async function () {
      const src = '{% for i in (1..5) %}' +
        '{% if i == 4 %}breaking{% break %}{% endif %}' +
        '{{ i }}' +
        '{% endfor %}'
      const html = await liquid.parseAndRender(src, scope)
      return expect(html).toBe('123breaking')
    })
    it('should not break template outside of forloop', async () => {
      const src = '{% for i in (1..5) %}' +
        '{{ i }}' +
        '{% break %}' +
        '{% endfor %}' +
        ' after'
      const html = await liquid.parseAndRender(src, scope)
      return expect(html).toBe('1 after')
    })
    it('should not break parent forloop', async function () {
      const src = `
      {%- for i in (1..3) -%}
        i:{{ i }},
        {%- for j in (1..3) -%}
          j:{{ j }},
          {%- break -%}
        {%- endfor -%}
      {%- endfor -%}`
      const html = await liquid.parseAndRender(src, scope)
      return expect(html).toBe('i:1,j:1,i:2,j:1,i:3,j:1,')
    })
  })

  describe('limit', function () {
    it('should support for with limit', async function () {
      const src = '{% for i in (1..5) limit:2 %}{{ i }}{% endfor %}'
      const html = await liquid.parseAndRender(src, scope)
      return expect(html).toBe('12')
    })
    it('should set forloop.last properly', async function () {
      const src = '{%for i in (1..10) limit:2 offset:3%}{{forloop.last}} {%endfor%}'
      const html = await liquid.parseAndRender(src, scope)
      return expect(html).toBe('false true ')
    })
    it('should set forloop.first properly', async function () {
      const src = '{%for i in (1..10) limit:2 offset:3%}{{forloop.first}} {%endfor%}'
      const html = await liquid.parseAndRender(src, scope)
      return expect(html).toBe('true false ')
    })
    it('should set forloop.length properly', function () {
      const src = '{%for i in (1..10) limit:2 offset:3%}{{forloop.length}} {%endfor%}'
      return expect(liquid.parseAndRender(src, scope))
        .resolves.toBe('2 2 ')
    })
    it('should not limit the loop for a nil limit', async function () {
      const src = '{%for i in (1..3) limit:nil%}{{i}}{%endfor%}-{%for i in (1..3) offset:1 limit:max%}{{i}}{%endfor%}'
      const html = await liquid.parseAndRender(src, { max: null })
      return expect(html).toBe('123-23')
    })

    it('should loop nothing for a negative limit', async function () {
      const src = '{%for i in (0..5) limit:-1%}{{i}}{%endfor%}-{%for i in (0..5) offset:1 limit:-1%}{{i}}{%endfor%}'
      const html = await liquid.parseAndRender(src, scope)
      return expect(html).toBe('-')
    })
  })

  describe('offset', function () {
    it('should support offset with limit', async function () {
      const src = '{% for i in (1..10) limit:2 offset:5%}{{ i }}{% endfor %}'
      const html = await liquid.parseAndRender(src, scope)
      return expect(html).toBe('67')
    })
    it('should set index properly', async function () {
      const src = '{%for i in (1..10) limit:2 offset:3%}{{forloop.index}} {%endfor%}'
      const html = await liquid.parseAndRender(src, scope)
      return expect(html).toBe('1 2 ')
    })
    it('should set index0 properly', async function () {
      const src = '{%for i in (1..10) limit:2 offset:3%}{{forloop.index0}} {%endfor%}'
      const html = await liquid.parseAndRender(src, scope)
      return expect(html).toBe('0 1 ')
    })
    it('should set rindex properly', async function () {
      const src = '{%for i in (1..10) limit:2 offset:3%}{{forloop.rindex}} {%endfor%}'
      const html = await liquid.parseAndRender(src, scope)
      return expect(html).toBe('2 1 ')
    })
    it('should set rindex0 properly', async function () {
      const src = '{%for i in (1..10) limit:2 offset:3%}{{forloop.rindex0}} {%endfor%}'
      const html = await liquid.parseAndRender(src, scope)
      return expect(html).toBe('1 0 ')
    })
    it('should continue from limit-ed loop', async function () {
      const src = '{%for i in arr limit:2%}{{i}}{%endfor%}-{%for i in arr offset:continue%}{{i}}{%endfor%}'
      const html = await liquid.parseAndRender(src, { arr: [1, 2, 3, 4, 5] })
      return expect(html).toBe('12-345')
    })
    it('should continue from a loop that itself uses offset:continue', async function () {
      const src = '{%for i in arr offset:continue limit:2%}{{i}}{%endfor%}-' +
        '{%for i in arr offset:continue limit:2%}{{i}}{%endfor%}-' +
        '{%for i in arr offset:continue%}{{i}}{%endfor%}'
      const html = await liquid.parseAndRender(src, { arr: [1, 2, 3, 4, 5] })
      return expect(html).toBe('12-34-5')
    })
    it('should continue nothing after a fully iterated offset:continue loop', async function () {
      const src = '{%for i in arr offset:continue%}{{i}}{%endfor%}-{%for i in arr offset:continue%}{{i}}{%else%}e{%endfor%}'
      const html = await liquid.parseAndRender(src, { arr: [1, 2, 3] })
      return expect(html).toBe('123-e')
    })
    it('should continue nothing for fully iterated loop', async function () {
      const src = '{%for i in arr%}{{i}}{%endfor%}-{%for i in arr offset:continue%}{{i}}{%endfor%}'
      const html = await liquid.parseAndRender(src, { arr: [1, 2, 3, 4, 5] })
      return expect(html).toBe('12345-')
    })
    it('should treat different variable names as different forloop', async function () {
      const src = '{%for i in (1..5)%}{{i}}{%endfor%}-{%for j in (1..5) offset:continue%}{{j}}{%endfor%}'
      const html = await liquid.parseAndRender(src, {})
      return expect(html).toBe('12345-12345')
    })
    it('should treat different collection names as different forloop', async function () {
      const src = '{%for i in arr1%}{{i}}{%endfor%}-{%for i in arr2 offset:continue%}{{i}}{%endfor%}'
      const arr = [1, 2, 3, 4, 5]
      const html = await liquid.parseAndRender(src, { arr1: arr, arr2: arr })
      return expect(html).toBe('12345-12345')
    })
    it('should not skip items for a negative offset', async function () {
      const src = '{%for i in (0..3) offset:-2%}{{i}}{%endfor%}'
      const html = await liquid.parseAndRender(src, scope)
      return expect(html).toBe('0123')
    })
    it('should count limit from a negative offset', async function () {
      const src = '{%for i in (0..3) offset:-2 limit:3%}{{i}}{%endfor%}-{%for i in (0..5) offset:-2 limit:-1%}{{i}}{%endfor%}'
      const html = await liquid.parseAndRender(src, scope)
      return expect(html).toBe('0-')
    })
    it('should continue from a string offset', async function () {
      const src = '{%for i in arr offset:"1" limit:1%}{{i}}{%endfor%}-{%for i in arr offset:continue%}{{i}}{%endfor%}'
      const html = await liquid.parseAndRender(src, { arr: [1, 2, 3, 4, 5] })
      return expect(html).toBe('2-345')
    })
    it('should continue from a negative offset', async function () {
      const src = '{%for i in (0..3) offset:-2%}a{{i}}{%endfor%}{%for i in (0..3) offset:continue%}b{{i}}{%endfor%}'
      const html = await liquid.parseAndRender(src, scope)
      return expect(html).toBe('a0a1a2a3b2b3')
    })
  })

  describe('reversed', function () {
    it('should support for reversed in the last position', async function () {
      const src = '{% for i in (1..8) limit:2 reversed %}{{ i }}{% endfor %}'
      const html = await liquid.parseAndRender(src, scope)
      return expect(html).toBe('21')
    })

    it('should support for reversed in the first position', async function () {
      const src = '{% for i in (1..8) reversed limit:2 %}{{ i }}{% endfor %}'
      const html = await liquid.parseAndRender(src, scope)
      return expect(html).toBe('21')
    })

    it('should support for reversed in the first position with orderedFilterParameters=true', async function () {
      const liquid = new Liquid({ orderedFilterParameters: true })
      const src = '{% for i in (1..8) reversed limit:2 %}{{ i }}{% endfor %}'
      const html = await liquid.parseAndRender(src, scope)
      return expect(html).toBe('87')
    })

    it('should support for reversed in the middle position', async function () {
      const src = '{% for i in (1..8) offset:2 reversed limit:3 %}{{ i }}{% endfor %}'
      const html = await liquid.parseAndRender(src)
      return expect(html).toBe('543')
    })

    it('should support for reversed in the middle position with orderedFilterParameters=true', async function () {
      const liquid = new Liquid({ orderedFilterParameters: true })
      const src = '{% for i in (1..8) offset:2 reversed limit:3 %}{{ i }}{% endfor %}'
      const html = await liquid.parseAndRender(src)
      return expect(html).toBe('876')
    })
  })

  describe('sync', function () {
    it('should support sync', function () {
      const src = '{% for i in (1..5) %}{{i}}{%endfor%}'
      const html = liquid.parseAndRenderSync(src)
      return expect(html).toBe('12345')
    })
    it('should output contents before break', function () {
      const src = '{% for i in (1..5) %}' +
        '{% if i == 4 %}breaking{% break %}{% endif %}' +
        '{{ i }}' +
        '{% endfor %}'
      const html = liquid.parseAndRenderSync(src, scope)
      return expect(html).toBe('123breaking')
    })
    it('should support for with continue', function () {
      const src = '{% for i in (1..5) %}' +
              '{% if i == 4 %}continue{% continue %}{% endif %}{{i}}' +
              '{% endfor %}'
      const html = liquid.parseAndRenderSync(src, scope)
      return expect(html).toBe('123continue5')
    })
    it('should goto else for empty array', async function () {
      const src = '{%for c in emptyArray%}a{%else%}b{%endfor%}'
      const html = await liquid.parseAndRenderSync(src, scope)
      return expect(html).toBe('b')
    })
  })

  describe('iterables', function () {
    class MockIterable {
      * [Symbol.iterator] () {
        yield 'a'
        yield 'b'
        yield 'c'
      }
    }

    class MockEmptyIterable {
      * [Symbol.iterator] () {}
    }

    class MockIterableDrop extends Drop {
      * [Symbol.iterator] () {
        yield 'a'
        yield 'b'
        yield 'c'
      }
      toString () {
        return 'MockIterableDrop'
      }
    }

    it('should loop over iterable objects', function () {
      const src = '{% for i in someIterable %}{{i}}{%endfor%}'
      const html = liquid.parseAndRenderSync(src, { someIterable: new MockIterable() })
      return expect(html).toBe('abc')
    })
    it('should loop over iterable drops', function () {
      const src = '{{ someDrop }}: {% for i in someDrop %}{{i}}{%endfor%}'
      const html = liquid.parseAndRenderSync(src, { someDrop: new MockIterableDrop() })
      return expect(html).toBe('MockIterableDrop: abc')
    })
    it('should loop over iterable objects with a limit', function () {
      const src = '{% for i in someIterable limit:2 %}{{i}}{%endfor%}'
      const html = liquid.parseAndRenderSync(src, { someIterable: new MockIterable() })
      return expect(html).toBe('ab')
    })
    it('should loop over iterable objects with an offset', function () {
      const src = '{% for i in someIterable offset:1 %}{{i}}{%endfor%}'
      const html = liquid.parseAndRenderSync(src, { someIterable: new MockIterable() })
      return expect(html).toBe('bc')
    })
    it('should loop over iterable objects in reverse', function () {
      const src = '{% for i in someIterable reversed %}{{i}}{%endfor%}'
      const html = liquid.parseAndRenderSync(src, { someIterable: new MockIterable() })
      return expect(html).toBe('cba')
    })
    it('should go to else for an empty iterable', function () {
      const src = '{% for i in emptyIterable reversed %}{{i}}{%else%}EMPTY{%endfor%}'
      const html = liquid.parseAndRenderSync(src, { emptyIterable: new MockEmptyIterable() })
      return expect(html).toBe('EMPTY')
    })
    it('should support iterable names', function () {
      const src = '{% for i in someDrop %}{{forloop.name}} {%else%}EMPTY{%endfor%}'
      const html = liquid.parseAndRenderSync(src, { someDrop: new MockIterableDrop() })
      return expect(html).toBe('i-someDrop i-someDrop i-someDrop ')
    })
  })
  describe('parenthesized filter chains', function () {
    describe('when enabled', function () {
      const ge = new Liquid({ groupedExpressions: true })
      it('should support range with filtered RHS', function () {
        const src = '{% for i in (1..(items | size)) %}{{i}} {% endfor %}'
        const html = ge.parseAndRenderSync(src, { items: ['a', 'b', 'c'] })
        expect(html).toBe('1 2 3 ')
      })
    })
    describe('when disabled', function () {
      const ge = new Liquid({ groupedExpressions: false })
      it('should throw for range with filtered RHS', function () {
        const src = '{% for i in (1..(items | size)) %}{{i}} {% endfor %}'
        expect(() => ge.parseAndRenderSync(src, { items: ['a', 'b', 'c'] })).toThrow('invalid range syntax')
      })
    })
  })
})
