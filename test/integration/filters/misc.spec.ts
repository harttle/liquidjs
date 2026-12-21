import { Liquid } from '../../../src/liquid'

describe('filters/object', function () {
  const liquid = new Liquid()
  describe('default', function () {
    it('false should use default', async () => expect(await liquid.parseAndRender('{{false | default: "a"}}')).toBe('a'))
    it('empty string should use default', async () => expect(await liquid.parseAndRender('{{"" | default: "a"}}')).toBe('a'))
    it('empty array should use default', async () => expect(await liquid.parseAndRender('{{arr | default: "a"}}', { arr: [] })).toBe('a'))
    it('non-empty string should not use default', async () => expect(await liquid.parseAndRender('{{" " | default: "a"}}')).toBe(' '))
    it('nil should use default', async () => expect(await liquid.parseAndRender('{{nil | default: "a"}}')).toBe('a'))
    it('undefined should use default', async () => expect(await liquid.parseAndRender('{{not_defined | default: "a"}}')).toBe('a'))
    it('true should not use default', async () => expect(await liquid.parseAndRender('{{true | default: "a"}}')).toBe('true'))
    it('0 should not use default', async () => expect(await liquid.parseAndRender('{{0 | default: "a"}}')).toBe('0'))
    it('should output false when allow_false=true', async () => expect(await liquid.parseAndRender('{{false | default: true, allow_false: true}}')).toBe('false'))
    it('should output default without allow_false', async () => expect(await liquid.parseAndRender('{{false | default: true}}')).toBe('true'))
    it('should output default when allow_false=false', async () => expect(await liquid.parseAndRender('{{false | default: true, allow_false: false}}')).toBe('true'))
    it('should throw for additional args', () => {
      const src = `{{ age | default: 'now'  date: '%d'}}` // missing `|` before `date`
      return expect(liquid.parseAndRender(src)).rejects.toThrow(/unexpected character "date: '%d'"/)
    })
  })
  describe('json', function () {
    it('should stringify string', async () => expect(await liquid.parseAndRender('{{"foo" | json}}')).toBe('"foo"'))
    it('should stringify number', async () => expect(await liquid.parseAndRender('{{2 | json}}')).toBe('2'))
    it('should stringify object', async () => expect(await liquid.parseAndRender('{{obj | json}}', { obj: { foo: 'bar' } })).toBe('{"foo":"bar"}'))
    it('should stringify array', async () => expect(await liquid.parseAndRender('{{arr | json}}', { arr: [-2, 'a'] })).toBe('[-2,"a"]'))
    it('should support space', () => {
      const scope = { obj: { foo: 'foo', bar: 'bar' } }
      const result = '{\n    "foo": "foo",\n    "bar": "bar"\n}'
      expect(liquid.parseAndRenderSync('{{obj | json: 4}}', scope)).toBe(result)
    })
  })
  describe('flatten_keys', function () {
    it('should join the path to each leaf with dots', () => {
      const obj = { session: { user_agents: ['curl'], source_ips: ['10.0.0.1'] }, count: 3 }
      expect(liquid.parseAndRenderSync('{{obj | flatten_keys | json}}', { obj })).toBe('{"session.user_agents":["curl"],"session.source_ips":["10.0.0.1"],"count":3}')
    })
    it('should keep arrays, null and empty objects as leaves', () => {
      const obj = { a: [{ b: 1 }], c: null, d: {} }
      expect(liquid.parseAndRenderSync('{{obj | flatten_keys | json}}', { obj })).toBe('{"a":[{"b":1}],"c":null,"d":{}}')
    })
    it('should keep an empty key as part of the path', () => {
      const obj = { '': { a: 1 }, a: 2 }
      expect(liquid.parseAndRenderSync('{{obj | flatten_keys | json}}', { obj })).toBe('{".a":1,"a":2}')
    })
    it('should keep a key named __proto__', () => {
      const obj = JSON.parse('{"a":{"__proto__":1}}')
      expect(liquid.parseAndRenderSync('{{obj | flatten_keys | json}}', { obj })).toBe('{"a.__proto__":1}')
    })
    it('should return a value that is not an object unchanged', () => {
      expect(liquid.parseAndRenderSync('{{"foo" | flatten_keys}}')).toBe('foo')
      expect(liquid.parseAndRenderSync('{{arr | flatten_keys | json}}', { arr: [1, 2] })).toBe('[1,2]')
    })
    it('should return a value that is not a plain object unchanged', () => {
      class Foo { a = { b: 1 } }
      expect(liquid.parseAndRenderSync('{{foo | flatten_keys | json}}', { foo: new Foo() })).toBe('{"a":{"b":1}}')
      expect(liquid.parseAndRenderSync('{{date | flatten_keys | json}}', { date: new Date(0) })).toBe('"1970-01-01T00:00:00.000Z"')
    })
    it('should keep a nested value that is not a plain object as a leaf', () => {
      class Foo { a = { b: 1 } }
      expect(liquid.parseAndRenderSync('{{obj | flatten_keys | json}}', { obj: { x: { foo: new Foo() } } })).toBe('{"x.foo":{"a":{"b":1}}}')
    })
    it('should keep a cyclic reference as a leaf', () => {
      const obj: Record<string, any> = { a: { b: 1 } }
      obj.a.self = obj.a
      expect(liquid.parseAndRenderSync('{{obj | flatten_keys | inspect}}', { obj })).toBe('{"a.b":1,"a.self":{"b":1,"self":"[Circular]"}}')
    })
    it('should charge memoryLimit for the paths it builds', () => {
      const liquid = new Liquid({ memoryLimit: 5 })
      expect(() => liquid.parseAndRenderSync('{{obj | flatten_keys}}', { obj: { aaaa: { bbbb: 1 } } })).toThrow(/memory alloc limit exceeded/)
    })
  })
  describe('jsonify', function () {
    it('should stringify string', async () => expect(await liquid.parseAndRender('{{"foo" | jsonify}}')).toBe('"foo"'))
  })
  describe('inspect', function () {
    it('should inspect string', async () => expect(await liquid.parseAndRender('{{"foo" | inspect}}')).toBe('"foo"'))
    it('should inspect object', () => {
      const text = '{{foo | inspect}}'
      const foo = { bar: 'bar' }
      const expected = '{"bar":"bar"}'
      return expect(liquid.parseAndRenderSync(text, { foo })).toBe(expected)
    })
    it('should inspect cyclic object', () => {
      const text = '{{foo | inspect}}'
      const foo: any = { bar: { coo: 'coo' } }
      foo.foo = foo
      const expected = '{"bar":{"coo":"coo"},"foo":"[Circular]"}'
      return expect(liquid.parseAndRenderSync(text, { foo })).toBe(expected)
    })
    it('should support space argument', () => {
      const text = '{{foo | inspect: 4}}'
      const foo: any = { bar: 'bar' }
      foo.foo = foo
      const expected = '{\n    "bar": "bar",\n    "foo": "[Circular]"\n}'
      return expect(liquid.parseAndRenderSync(text, { foo })).toBe(expected)
    })
  })
  describe('to_integer', function () {
    it('should stringify string', () => expect(liquid.parseAndRenderSync('{{ "123" | to_integer | json }}')).toBe('123'))
  })
})
