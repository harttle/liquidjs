import { test } from '../../stub/render'
import { Liquid } from '../../../src/liquid'

describe('filters/html', function () {
  let liquid: Liquid
  beforeEach(() => {
    liquid = new Liquid()
  })
  describe('escape', function () {
    it('should escape \' and &', function () {
      return test('{{ "Have you read \'James & the Giant Peach\'?" | escape }}',
        'Have you read &#39;James &amp; the Giant Peach&#39;?')
    })
    it('should escape normal string', function () {
      return test('{{ "Tetsuro Takara" | escape }}', 'Tetsuro Takara')
    })
    it('should escape undefined', function () {
      return test('{{ nonExistent.value | escape }}', '')
    })
  })
  describe('escape_once', function () {
    it('should do escape', () =>
      test('{{ "1 < 2 & 3" | escape_once }}', '1 &lt; 2 &amp; 3'))
    it('should not escape twice',
      () => test('{{ "1 &lt; 2 &amp; 3" | escape_once }}', '1 &lt; 2 &amp; 3'))
    it('should not escape existing named or decimal entities', () =>
      test('{{ "&quot;hi&quot; &copy; &#8212; &nbsp;" | escape_once }}', '&quot;hi&quot; &copy; &#8212; &nbsp;'))
    it('should escape & that does not start an entity', () =>
      test('{{ "a & b &; &#x27; &c" | escape_once }}', 'a &amp; b &amp;; &amp;#x27; &amp;c'))
    it('should escape nil value to empty string', () =>
      test('{{ undefinedValue | escape_once }}', ''))
  })
  describe('xml_escape', function () {
    it('should xml_escape \' and &', function () {
      return test('{{ "Have you read \'James & the Giant Peach\'?" | xml_escape }}',
        'Have you read &#39;James &amp; the Giant Peach&#39;?')
    })
  })
  describe('newline_to_br', function () {
    it('should support string_with_newlines', function () {
      const src = '{% capture string_with_newlines %}\n' +
              'Hello\n' +
              'there\r\n' +
              '{% endcapture %}' +
              '{{ string_with_newlines | newline_to_br }}'
      const dst = '<br />\n' +
              'Hello<br />\n' +
              'there<br />\n'
      return test(src, dst)
    })
  })
  describe('strip_html', function () {
    it('should strip all tags', function () {
      return test('{{ "Have <em>you</em> read <cite><a href=&quot;https://en.wikipedia.org/wiki/Ulysses_(novel)&quot;>Ulysses</a></cite>?" | strip_html }}',
        'Have you read Ulysses?')
    })
    it('should strip all comment tags', function () {
      return test('{{ "<!--Have you read-->Ulysses?" | strip_html }}',
        'Ulysses?')
    })
    it('should strip multiline comments', function () {
      expect(liquid.parseAndRenderSync('{{"<!--foo\r\nbar \ncoo\t  \r\n  -->"|strip_html}}')).toBe('')
    })
    it('should treat > inside comments as comment content (not a tag end)', function () {
      expect(liquid.parseAndRenderSync('{{ "<!-- a > b -->after" | strip_html }}')).toBe('after')
    })
    it('should strip all style tags and their contents', function () {
      return test('{{ "<style>cite { font-style: italic; }</style><cite>Ulysses<cite>?" | strip_html }}',
        'Ulysses?')
    })
    it('should strip multiline styles', function () {
      expect(liquid.parseAndRenderSync('{{"<style> \n.header {\r\n  color: black;\r\n}\n</style>" | strip_html}}')).toBe('')
    })
    it('should strip all scripts tags and their contents', function () {
      return test('{{ "<script async>console.log(\'hello world\')</script><cite>Ulysses<cite>?" | strip_html }}',
        'Ulysses?')
    })
    it('should strip multiline scripts', function () {
      expect(liquid.parseAndRenderSync('{{ "<script> \nfoo\r\nbar\n</script>" | strip_html }}')).toBe('')
    })
    it('should not strip non-matched <script>', function () {
      expect(liquid.parseAndRenderSync('{{ "<script></script>text<script></script>" | strip_html }}')).toBe('text')
    })
    it('should strip until empty', function () {
      return test('{{"<br/><br />< p ></p></ p >" | strip_html }}', '')
    })
    it('should strip generic tags spanning ASCII newlines inside the tag', function () {
      expect(liquid.parseAndRenderSync('{{"<img\nsrc=x\nonerror=alert(1)>" | strip_html}}')).toBe('')
      expect(liquid.parseAndRenderSync('{{"<img\rsrc=x\ronerror=alert(1)>" | strip_html}}')).toBe('')
      expect(liquid.parseAndRenderSync('{{"<svg\nonload=alert(1)>" | strip_html}}')).toBe('')
    })
    it('should not loop on unclosed openers (GHSA-m7fp-h3p4-hr49)', function () {
      expect(liquid.parseAndRenderSync('{{ "a<" | strip_html }}')).toBe('a<')
      expect(liquid.parseAndRenderSync('{{ "hello<world<again" | strip_html }}')).toBe('hello<world<again')
    })
    it('should strip uppercase and mixed-case script and style blocks', function () {
      expect(liquid.parseAndRenderSync('{{ "<SCRIPT>alert(1)</SCRIPT>hello" | strip_html }}')).toBe('hello')
      expect(liquid.parseAndRenderSync('{{ "<Script type=\\"text/javascript\\">foo()</script>bar" | strip_html }}')).toBe('bar')
      expect(liquid.parseAndRenderSync('{{ "<STYLE>body { color: red; }</STYLE>hello" | strip_html }}')).toBe('hello')
      expect(liquid.parseAndRenderSync('{{ "<Style>a{}</STYLE>ok" | strip_html }}')).toBe('ok')
      expect(liquid.parseAndRenderSync('{{ "İ<SCRIPT>alert(1)</SCRIPT>İ" | strip_html }}')).toBe('İİ')
      expect(liquid.parseAndRenderSync('{{ "<SCRIPT>foo" | strip_html }}')).toBe('foo')
    })
  })
})
