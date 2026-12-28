import { Liquid } from '../../../src/liquid'

describe('range output', function () {
  const liquid = new Liquid()
  const render = (src: string) => liquid.parseAndRender(src)

  it('should print begin..end like Shopify/liquid', async function () {
    expect(await render('{{ (1..3) }}')).toBe('1..3')
    expect(await render('{% assign r = (1..3) %}{{ r }}')).toBe('1..3')
    expect(await render('{% echo (-1..1) %}')).toBe('-1..1')
    expect(await render('{{ (3..1) }}')).toBe('3..1')
    expect(await render('{{ (1..3) | append: "!" }}')).toBe('1..3!')
  })

  it('should still behave as an array elsewhere', async function () {
    expect(await render('{% assign r = (1..3) %}{% for i in r %}{{ i }}{% endfor %}')).toBe('123')
    expect(await render('{{ (1..3) | join }}')).toBe('1 2 3')
    expect(await render('{{ (1..3) | size }}')).toBe('3')
    expect(await render('{{ (1..3) | reverse }}')).toBe('321')
    expect(await render('{% if (1..3) contains 2 %}yes{% endif %}')).toBe('yes')
  })
})
