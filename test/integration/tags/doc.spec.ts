import { Liquid } from '../../../src/liquid'
import { ParseStream } from '../../../src/parser'

describe('tags/doc', function () {
  const liquid = new Liquid()
  it('should render nothing', async function () {
    const src = 'a{% doc %}\n  @param {string} foo\n\n  @example\n  {% render "bar", foo: foo %}\n{% enddoc %}b'
    const html = await liquid.parseAndRender(src)
    return expect(html).toBe('ab')
  })
  it('should support sync', function () {
    const html = liquid.parseAndRenderSync('a{% doc %}{{ foo }}{% enddoc %}b')
    return expect(html).toBe('ab')
  })
  it('should support whitespace control', async function () {
    const src = 'a {%- doc -%} x {%- enddoc -%} b'
    const html = await liquid.parseAndRender(src)
    return expect(html).toBe('ab')
  })
  it('should allow invalid content', function () {
    expect(liquid.parseAndRenderSync('{% doc %}{% if ... %}{% foo %}{% raw %}{% enddoc %}a')).toBe('a')
    expect(liquid.parseAndRenderSync('{% doc %}{{ foo {% enddoc %}a')).toBe('a')
    expect(liquid.parseAndRenderSync('{% doc %}{% doc {% enddoc %}a')).toBe('a')
  })
  it('should be ignored inside comments', function () {
    const split = '{% comment %}{% doc %}{% endcomment %}a{% comment %}{% enddoc %}{% endcomment %}'
    expect(liquid.parseAndRenderSync(split)).toBe('a')
    expect(liquid.parseAndRenderSync(split + '{% doc %}{{ foo {% enddoc %}b')).toBe('ab')
  })
  it('should be kept as text inside raw', function () {
    const html = liquid.parseAndRenderSync('{% raw %}{% doc %}{% endraw %}')
    return expect(html).toBe('{% doc %}')
  })
  it('should throw when there are arguments', function () {
    return expect(liquid.parseAndRender('{% doc foo %}{% enddoc %}'))
      .rejects.toThrow('unexpected "foo"')
  })
  it('should throw when nested', function () {
    return expect(liquid.parseAndRender('{% doc %}{% doc %}{% enddoc %}'))
      .rejects.toThrow('nested doc tags are not allowed, line:1, col:10')
  })
  it('should throw when not closed', async function () {
    await expect(liquid.parseAndRender('{% doc %}foo'))
      .rejects.toThrow('doc "{% doc %}foo" not closed')
    await expect(liquid.parseAndRender('{% liquid doc %}'))
      .rejects.toThrow('tag doc not closed')
  })
  it('should not affect a custom doc tag which renders its content', function () {
    const engine = new Liquid()
    engine.registerTag('doc', {
      parse (token, remainTokens) {
        this.templates = []
        const stream: ParseStream = this.liquid.parser.parseStream(remainTokens)
          .on('tag:enddoc', () => stream.stop())
          .on('template', tpl => this.templates.push(tpl))
        stream.start()
      },
      * render (ctx, emitter) {
        yield this.liquid.renderer.renderTemplates(this.templates, ctx, emitter)
      }
    })
    expect(engine.parseAndRenderSync('{% doc %}{{ "foo" }}{% enddoc %}')).toBe('foo')
  })
  it('should not affect a custom doc tag without an end tag', function () {
    const engine = new Liquid()
    engine.registerTag('doc', { render: () => 'foo' })
    expect(engine.parseAndRenderSync('{% doc %}{{ "bar" }}')).toBe('foobar')
  })
})
