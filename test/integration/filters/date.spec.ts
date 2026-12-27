import { LiquidOptions } from '../../../src/liquid-options'
import { Liquid } from '.././../../src/liquid'
import { test } from '../../stub/render'
import { disableIntl } from '../../stub/no-intl'

describe('filters/date', function () {
  const liquid = new Liquid({ locale: 'en-US' })

  describe('constructor', () => {
    it('should create a new Date when given "now"', function () {
      return test('{{ "now" | date: "%Y"}}', (new Date()).getFullYear().toString())
    })
    it('should create a new Date when given "today"', function () {
      return test('{{ "today" | date: "%Y"}}', (new Date()).getFullYear().toString())
    })
    it('should create from number', async function () {
      const time = new Date('2017-03-07T12:00:00').getTime() / 1000
      return test('{{ time | date: "%Y-%m-%dT%H:%M:%S" }}', { time }, '2017-03-07T12:00:00')
    })
    it('should create from number-like string', async function () {
      const time = String(new Date('2017-03-07T12:00:00').getTime() / 1000)
      return test('{{ time | date: "%Y-%m-%dT%H:%M:%S" }}', { time }, '2017-03-07T12:00:00')
    })
    it('should treat null as invalid', () => {
      const time = null
      return test('{{ time | date: "%Y-%m-%dT%H:%M:%S" }}', { time }, '')
    })
    it('should treat nil as invalid', () => {
      expect(liquid.parseAndRenderSync('{{ nil | date: "%Y-%m-%dT%H:%M:%S", "Asia/Shanghai" }}')).toEqual('')
    })
    it('should treat undefined as invalid', () => {
      expect(liquid.parseAndRenderSync('{{ num | date: "%Y-%m-%dT%H:%M:%S", "Asia/Shanghai" }}', { num: undefined })).toEqual('')
    })
  })

  it('should support date: %a %b %d %Y', function () {
    const date = new Date()
    return test('{{ date | date:"%a %b %d %Y"}}', { date }, date.toDateString())
  })
  describe('%a', () => {
    it('should support short week day', () => {
      const tpl = '{{ "2024-07-21T20:24:00.000Z" | date: "%a", "Asia/Shanghai" }}'
      expect(liquid.parseAndRenderSync(tpl)).toEqual('Mon')
    })
    it('should support short week day with timezone', () => {
      const tpl = '{{ "2024-07-21T20:24:00.000Z" | date: "%a", "America/New_York" }}'
      expect(liquid.parseAndRenderSync(tpl)).toEqual('Sun')
    })
    it('should support short week day with locale', () => {
      const liquid = new Liquid({ locale: 'zh-CN' })
      const tpl = '{{ "2024-07-21T20:24:00.000Z" | date: "%a", "America/New_York" }}'
      expect(liquid.parseAndRenderSync(tpl)).toEqual('周日')
    })
  })
  describe('%b', () => {
    it('should support short month', () => {
      const tpl = '{{ "2024-07-31T20:24:00.000Z" | date: "%b", "Asia/Shanghai" }}'
      expect(liquid.parseAndRenderSync(tpl)).toEqual('Aug')
    })
    it('should support short week day with locale', () => {
      const liquid = new Liquid({ locale: 'zh-CN' })
      const tpl = '{{ "2024-07-31T20:24:00.000Z" | date: "%b", "Asia/Shanghai" }}'
      expect(liquid.parseAndRenderSync(tpl)).toEqual('8月')
    })
  })
  describe('Intl compatibility', () => {
    disableIntl()
    it('should use English if Intl not supported', () => {
      const liquid = new Liquid()
      const tpl = '{{ "2024-07-31T20:24:00.000Z" | date: "%b", "Asia/Shanghai" }}'
      expect(liquid.parseAndRenderSync(tpl)).toEqual('Aug')
    })
    it('should use English if Intl not supported even for other locales', () => {
      const liquid = new Liquid({ locale: 'zh-CN' })
      const tpl = '{{ "2024-07-31T20:24:00.000Z" | date: "%b", "Asia/Shanghai" }}'
      expect(liquid.parseAndRenderSync(tpl)).toEqual('Aug')
    })
  })
  it('should return input that is not a valid date when a timezone is given', function () {
    return test('{{ "not-a-date" | date: "%Y", "America/Chicago" }}|{{ "" | date: "%Y", "America/Chicago" }}', 'not-a-date|')
  })
  it('should support "now"', function () {
    // sample: Thursday, February 2, 2023 at 6:25 pm +0000
    return test('{{ "now" | date }}', /\w+, \w+ \d+, \d\d\d\d at \d+:\d\d [ap]m [-+]\d\d\d\d/)
  })
  it('should parse as Date when given a timezoneless string', function () {
    return test('{{ "1991-02-22T00:00:00" | date: "%Y-%m-%dT%H:%M:%S"}}', '1991-02-22T00:00:00')
  })
  describe('when preserveTimezones is enabled', function () {
    const opts: LiquidOptions = { preserveTimezones: true, locale: 'en-US' }

    it('should not change the timezone between input and output', function () {
      return test('{{ "1990-12-31T23:00:00Z" | date: "%Y-%m-%dT%H:%M:%S"}}', '1990-12-31T23:00:00', undefined, opts)
    })
    it('should apply numeric timezone offset (0)', function () {
      return test('{{ "1990-12-31T23:00:00+00:00" | date: "%Y-%m-%dT%H:%M:%S %z"}}', '1990-12-31T23:00:00 +0000', undefined, opts)
    })
    it('should apply numeric timezone offset (-1)', function () {
      return test('{{ "1990-12-31T23:00:00-01:00" | date: "%Y-%m-%dT%H:%M:%S %z"}}', '1990-12-31T23:00:00 -0100', undefined, opts)
    })
    it('should apply numeric timezone offset (+2.30)', function () {
      return test('{{ "1990-12-31T23:00:00+02:30" | date: "%Y-%m-%dT%H:%M:%S %z"}}', '1990-12-31T23:00:00 +0230', undefined, opts)
    })
    it('should support timezone in more casual JavaScript Date', async () => {
      await test('{{ "2025-01-02 03:04:05 -0100" | date: "%Y-%m-%dT%H:%M:%S %z" }}', '2025-01-02T03:04:05 -0100', undefined, opts)
      await test('{{ "2025-01-02 03:04:05 -0100" | date }}', 'Thursday, January 2, 2025 at 3:04 am -0100', undefined, opts)
    })
    it('should automatically work when timezone not specified', function () {
      return test('{{ "1990-12-31T23:00:00" | date: "%Y-%m-%dT%H:%M:%S"}}', '1990-12-31T23:00:00', undefined, opts)
    })
  })
  it('should render string as string if not valid', function () {
    return test('{{ "foo" | date: "%Y"}}', 'foo')
  })
  it('should render object as string', function () {
    return test('{{ obj | date: "%Y"}}', { obj: {} }, '[object Object]')
  })
  it('should support manipulation', async function () {
    return test('{{ date | date: "%s" | minus : 604800  | date: "%Y-%m-%dT%H:%M:%S"}}',
      { date: new Date('2017-03-07T12:00:00') },
      '2017-02-28T12:00:00'
    )
  })
  describe('timezoneOffset', function () {
    // -06:00
    const opts: LiquidOptions = { timezoneOffset: 360 }

    it('should offset UTC date literal', function () {
      return test('{{ "1990-12-31T23:00:00Z" | date: "%Y-%m-%dT%H:%M:%S"}}', '1990-12-31T17:00:00', undefined, opts)
    })
    it('should support timezone offset argument', function () {
      return test('{{ "1990-12-31T23:00:00Z" | date: "%Y-%m-%dT%H:%M:%S", 360}}', '1990-12-31T17:00:00')
    })
    it('should support timezone without format', function () {
      return test('{{ "2022-12-08T03:22:18.000Z" | date: nil, "America/Cayman" }}', 'Wednesday, December 7, 2022 at 10:22 pm -0500')
    })
    it('should support timezone name argument', function () {
      return test('{{ "1990-12-31T23:00:00Z" | date: "%Y-%m-%dT%H:%M:%S", "Asia/Colombo" }}', '1991-01-01T04:30:00')
    })
    it('should support timezone name argument when DST is not active', function () {
      return test('{{ "2021-01-01T23:00:00Z" | date: "%Y-%m-%dT%H:%M:%S", "America/New_York" }}', '2021-01-01T18:00:00')
    })
    it('should support timezone name argument when DST is active', function () {
      return test('{{ "2021-06-01T23:00:00Z" | date: "%Y-%m-%dT%H:%M:%S", "America/New_York" }}', '2021-06-01T19:00:00')
    })
    it('should not shift %s by the timezone name argument', function () {
      return test('{{ "2026-06-30T21:00:00Z" | date: "%s", "America/Toronto" }}', '1782853200')
    })
    it('should not shift %s by the timezone offset argument', function () {
      return test('{{ "2026-06-30T21:00:00Z" | date: "%s", 360 }}', '1782853200')
    })
    it('should not shift %s by the timezoneOffset option', function () {
      return test('{{ "2026-06-30T21:00:00Z" | date: "%s" }}', '1782853200', undefined, opts)
    })
    it('should truncate %s toward the epoch like Ruby strftime', function () {
      return test('{{ "2026-06-30T17:00:00.500Z" | date: "%s" }}', '1782838800')
    })
    describe('around host DST transitions', function () {
      // every instant within an hour of a host UTC offset change in 2021 (none if the host has no DST)
      const instants: string[] = []
      for (let t = Date.UTC(2021, 0, 1); t < Date.UTC(2022, 0, 1); t += 30 * 60 * 1000) {
        if (new Date(t).getTimezoneOffset() === new Date(t + 30 * 60 * 1000).getTimezoneOffset()) continue
        for (const delta of [-90, -60, -30, 0, 30, 60, 90]) {
          instants.push(new Date(t + delta * 60 * 1000).toISOString().slice(0, 19))
        }
      }
      instants.push('2021-06-01T12:00:00')
      it.each(instants)('should render %s as the same wall-clock time under timezoneOffset 0', function (iso) {
        return test('{{ "' + iso + 'Z" | date: "%Y-%m-%dT%H:%M:%S" }}', iso, undefined, { timezoneOffset: 0 })
      })
      it.each(instants)('should render %s as the same wall-clock time under a timezone argument', function (iso) {
        return test('{{ "' + iso + 'Z" | date: "%Y-%m-%dT%H:%M:%S", 0 }}', iso)
      })
      // hours away from the America/New_York transitions, which lie between the UTC and target wall-clock times
      it.each([
        ['2021-03-14T04:00:00', 'America/New_York', '2021-03-13T23:00:00 -0500'],
        ['2021-03-13T22:00:00', 'Asia/Tokyo', '2021-03-14T07:00:00 +0900'],
        ['2021-11-07T03:00:00', 'America/New_York', '2021-11-06T23:00:00 -0400'],
        ['2021-11-06T22:00:00', 'Asia/Tokyo', '2021-11-07T07:00:00 +0900']
      ])('should render %s in %s', function (iso, timezone, expected) {
        return test('{{ "' + iso + 'Z" | date: "%Y-%m-%dT%H:%M:%S %z", "' + timezone + '" }}', expected)
      })
    })
    it('should offset date literal with timezone 00:00 specified', function () {
      return test('{{ "1990-12-31T23:00:00+00:00" | date: "%Y-%m-%dT%H:%M:%S"}}', '1990-12-31T17:00:00', undefined, opts)
    })
    it('should offset date literal with timezone -01:00 specified', function () {
      return test('{{ "1990-12-31T23:00:00-01:00" | date: "%Y-%m-%dT%H:%M:%S"}}', '1990-12-31T18:00:00', undefined, opts)
    })
    it('should offset date from scope (timezone offset)', function () {
      const scope = { date: new Date('1990-12-31T23:00:00Z') }
      return test('{{ date | date: "%Y-%m-%dT%H:%M:%S"}}', scope, '1990-12-31T17:00:00', opts)
    })
    it('should offset date from scope (timezone name)', function () {
      const scope = { date: new Date('1990-12-31T23:00:00Z') }
      return test('{{ date | date: "%Y-%m-%dT%H:%M:%S"}}', scope, '1990-12-31T17:00:00', { timezoneOffset: 'America/Merida' })
    })
    it('should reflect timezoneOffset', function () {
      const scope = { date: new Date('1990-12-31T23:00:00Z') }
      return test('{{ date | date: "%z"}}', scope, '-0600', opts)
    })
    it('opts.timezoneOffset should work with `preserveTimezones`', function () {
      const opts: LiquidOptions = { timezoneOffset: 600, preserveTimezones: true }
      return test('{{ "1990-12-31T23:00:00+02:30" | date: "%Y-%m-%dT%H:%M:%S"}}', '1990-12-31T23:00:00', undefined, opts)
    })
    it('timezoneOffset should work with `preserveTimezones`', async () => {
      const liquid = new Liquid({ preserveTimezones: true })
      const html = liquid.parseAndRenderSync('{{ "1990-12-31T23:00:00Z" | date: "%Y-%m-%dT%H:%M:%S", "Asia/Colombo" }}')
      expect(html).toEqual('1991-01-01T04:30:00')
    })
    it('should use runtime default timezone when not specified', async () => {
      const liquid = new Liquid()
      const html = liquid.parseAndRenderSync('{{ "1990-12-31T23:00:00Z" | date: "%Z" }}')
      expect(html).toEqual(Intl.DateTimeFormat().resolvedOptions().timeZone)
    })
    it('should use in-place timezoneOffset as timezone name', async () => {
      const liquid = new Liquid({ preserveTimezones: true })
      const html = liquid.parseAndRenderSync('{{ "1990-12-31T23:00:00Z" | date: "%Y-%m-%dT%H:%M:%S %Z", "Asia/Colombo" }}')
      expect(html).toEqual('1991-01-01T04:30:00 Asia/Colombo')
    })
    it('should use options.timezoneOffset as default timezone name', function () {
      const opts: LiquidOptions = { timezoneOffset: 'Australia/Brisbane' }
      return test('{{ "1990-12-31T23:00:00.000Z" | date: "%Y-%m-%dT%H:%M:%S %Z"}}', '1991-01-01T10:00:00 Australia/Brisbane', undefined, opts)
    })
    it('should use given timezone offset number as timezone name', function () {
      const opts: LiquidOptions = { preserveTimezones: true }
      return test('{{ "1990-12-31T23:00:00+02:30" | date: "%Y-%m-%dT%H:%M:%S %:Z"}}', '1990-12-31T23:00:00 +02:30', undefined, opts)
    })
  })
  describe('dateFormat', function () {
    const optsWithoutDateFormat: LiquidOptions = { timezoneOffset: 360 } // -06:00
    // date.DEFAULT_FMT: '%A, %B %-e, %Y at %-l:%M %P %z'
    it('should use default format for date filters without format argument', function () {
      return test('{{ "2022-12-08T03:22:18.000Z" | date }}', 'Wednesday, December 7, 2022 at 9:22 pm -0600', undefined, optsWithoutDateFormat)
    })
    it('should use given date filter format argument and NOT default format', function () {
      return test('{{ "1990-12-31T23:00:00Z" | date: "%Y-%m-%dT%H:%M:%S" }}', '1990-12-31T17:00:00', undefined, optsWithoutDateFormat)
    })

    const optsWithDateFormat: LiquidOptions = { timezoneOffset: -330, dateFormat: '%d%q of %b %Y at %I:%M %P' } // -06:00, 31st of Dec 1990 at 11:00 pm
    it('should use configured `options.dateFormat` for date filters without format argument', function () {
      return test('{{ "2022-12-08T13:30:18.000Z" | date }}', '08th of Dec 2022 at 07:00 pm', undefined, optsWithDateFormat)
    })
    it('should use given date filter format argument and NOT `options.dateFormat`', function () {
      return test('{{ "1990-12-31T23:00:00Z" | date: "%Y-%m-%dT%H:%M:%S" }}', '1991-01-01T04:30:00', undefined, optsWithDateFormat)
    })
  })
  describe('strftime width / memoryLimit', () => {
    it('should charge memoryLimit for huge numeric strftime widths', () => {
      const liquid = new Liquid({ memoryLimit: 500 })
      expect(() => liquid.parseAndRenderSync('{{ d | date: f }}', { d: 'now', f: '%5000000d' }))
        .toThrow('memory alloc limit exceeded')
    })
    it('should charge memoryLimit for array format PoC', () => {
      const liquid = new Liquid({ memoryLimit: 50, renderLimit: 1e9 })
      expect(() => liquid.parseAndRenderSync('{{ d | date: f }}', { d: 'now', f: ['a'.repeat(2000000)] }))
        .toThrow('memory alloc limit exceeded')
    })
    it('should charge memoryLimit for object toString format PoC', () => {
      const liquid = new Liquid({ memoryLimit: 50, renderLimit: 1e9 })
      const huge = 'a'.repeat(2000000)
      const f = { toString: () => huge }
      expect(() => liquid.parseAndRenderSync('{{ d | date: f }}', { d: 'now', f }))
        .toThrow('memory alloc limit exceeded')
    })
    it('should honor numeric strftime pad width when memoryLimit allows', () => {
      const liquid = new Liquid({ memoryLimit: 1e7 })
      const out = liquid.parseAndRenderSync('{{ d | date: f }}', { d: 'now', f: '%5000d' })
      expect(out.length).toBe(5000)
      const tight = new Liquid({ memoryLimit: 100 })
      expect(() => tight.parseAndRenderSync('{{ d | date: f }}', { d: 'now', f: '%5000d' }))
        .toThrow('memory alloc limit exceeded')
    })
  })
})
describe('filters/date_to_xmlschema', function () {
  const liquid = new Liquid()
  it('should support literal date', function () {
    const output = liquid.parseAndRenderSync('{{ "1990-10-15T23:00:00" | date_to_xmlschema }}')
    expect(output).toMatch(/^1990-10-15T23:00:00[+-]\d\d:\d\d$/)
  })
  it('should timezoned date', function () {
    const liquid = new Liquid({ preserveTimezones: true })
    const output = liquid.parseAndRenderSync('{{ "2008-11-07T13:07:54-08:00" | date_to_xmlschema }}')
    expect(output).toEqual('2008-11-07T13:07:54-08:00')
  })
})
describe('filters/date_to_rfc822', function () {
  const liquid = new Liquid()
  it('should support literal date', function () {
    const output = liquid.parseAndRenderSync('{{ "1990-10-15T23:00:00" | date_to_rfc822 }}')
    expect(output).toMatch(/^Mon, 15 Oct 1990 23:00:00 [+-]\d{4}$/)
  })
  it('should timezoned date', function () {
    const liquid = new Liquid({ preserveTimezones: true })
    const output = liquid.parseAndRenderSync('{{ "2008-11-07T13:07:54-08:00" | date_to_rfc822 }}')
    expect(output).toEqual('Fri, 07 Nov 2008 13:07:54 -0800')
  })
  it('should use English names regardless of locale', function () {
    const liquid = new Liquid({ locale: 'zh-CN', preserveTimezones: true })
    const output = liquid.parseAndRenderSync('{{ "2008-11-07T13:07:54-08:00" | date_to_rfc822 }}')
    expect(output).toEqual('Fri, 07 Nov 2008 13:07:54 -0800')
  })
  it('should keep the offset of the input with preserveTimezones', function () {
    const liquid = new Liquid({ locale: 'zh-CN', preserveTimezones: true, timezoneOffset: 0 })
    const output = liquid.parseAndRenderSync('{{ "2008-11-07T23:30:00-08:00" | date_to_rfc822 }}')
    expect(output).toEqual('Fri, 07 Nov 2008 23:30:00 -0800')
  })
  it('should convert to timezoneOffset without preserveTimezones', function () {
    const liquid = new Liquid({ locale: 'zh-CN', timezoneOffset: 0 })
    const output = liquid.parseAndRenderSync('{{ "2008-11-07T23:30:00-08:00" | date_to_rfc822 }}')
    expect(output).toEqual('Sat, 08 Nov 2008 07:30:00 +0000')
  })
  it('should use timezoneOffset for a timestamp with preserveTimezones', function () {
    const liquid = new Liquid({ locale: 'zh-CN', preserveTimezones: true, timezoneOffset: 480 })
    const output = liquid.parseAndRenderSync('{{ 1226129400 | date_to_rfc822 }}')
    expect(output).toEqual('Fri, 07 Nov 2008 23:30:00 -0800')
  })
})
describe('filters/date_to_string', function () {
  const liquid = new Liquid({ preserveTimezones: true })
  it('should default to non-ordinal, UK', function () {
    const output = liquid.parseAndRenderSync('{{ "2008-11-07T13:07:54-08:00" | date_to_string }}')
    expect(output).toEqual('07 Nov 2008')
  })
  it('should support ordinal, US', function () {
    const output = liquid.parseAndRenderSync('{{ "2008-11-07T13:07:54-08:00" | date_to_string: "ordinal", "US" }}')
    expect(output).toEqual('Nov 7th, 2008')
  })
  it('should render none if not valid', function () {
    const output = liquid.parseAndRenderSync('{{ "hello" | date_to_string: "ordinal", "US" }}')
    expect(output).toEqual('hello')
  })
})

describe('filters/date_to_long_string', function () {
  const liquid = new Liquid({ preserveTimezones: true })
  it('should default to non-ordinal, UK', function () {
    const output = liquid.parseAndRenderSync('{{ "2008-11-07T13:07:54-08:00" | date_to_long_string }}')
    expect(output).toEqual('07 November 2008')
  })
  it('should support ordinal, US', function () {
    const output = liquid.parseAndRenderSync('{{ "2008-11-07T13:07:54-08:00" | date_to_long_string: "ordinal", "US" }}')
    expect(output).toEqual('November 7th, 2008')
  })
  it('should support ordinal, UK', function () {
    const output = liquid.parseAndRenderSync('{{ "2008-11-07T13:07:54-08:00" | date_to_long_string: "ordinal" }}')
    expect(output).toEqual('7th November 2008')
  })
})
