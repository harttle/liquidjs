import { getDateTimeFormat } from './intl'
import { isString } from './underscore'

// one minute in milliseconds
const OneMinute = 60000
/**
 * Need support both ISO8601 and RFC2822 as in major browsers & NodeJS
 * RFC2822: https://datatracker.ietf.org/doc/html/rfc2822#section-3.3
 */
const TIMEZONE_PATTERN = /([zZ]|([+-])(\d{2}):?(\d{2}))$/
const monthNames = [
  'January', 'February', 'March', 'April', 'May', 'June', 'July', 'August',
  'September', 'October', 'November', 'December'
]
const monthNamesShort = monthNames.map(name => name.slice(0, 3))
const dayNames = [
  'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'
]
const dayNamesShort = dayNames.map(name => name.slice(0, 3))

const MAX_TIMEZONE_FORMATS = 100
const timezoneFormats = new Map<string, Intl.DateTimeFormat>()
const MAX_NAME_FORMATS = 100
const nameFormats = new Map<string, Intl.DateTimeFormat>()

// Same output as date.toLocaleString('en-US', { timeZone }), which builds a new Intl.DateTimeFormat on every call
function formatInTimezone (date: Date, timeZone: string): string {
  const DateTimeFormat = getDateTimeFormat()
  if (!DateTimeFormat || isNaN(date.getTime())) return date.toLocaleString('en-US', { timeZone })
  let format = timezoneFormats.get(timeZone)
  if (!format) {
    format = new DateTimeFormat('en-US', {
      timeZone,
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      hour: 'numeric',
      minute: 'numeric',
      second: 'numeric'
    })
    if (timezoneFormats.size >= MAX_TIMEZONE_FORMATS) timezoneFormats.clear()
    timezoneFormats.set(timeZone, format)
  }
  return format.format(date)
}

/**
 * A date implementation with timezone info, just like Ruby date
 *
 * Implementation:
 * - read the requested wall-clock fields in UTC, including times skipped by the host timezone
 * - rewrite getTimezoneOffset() to trick strftime
 */
export class LiquidDate {
  private timezoneOffset: number
  private timezoneName: string
  private date: Date
  private displayDate: Date
  private DateTimeFormat = getDateTimeFormat()
  public timezoneFixed: boolean
  constructor (
    init: string | number | Date,
    private locale: string,
    timezone?: number | string
  ) {
    this.date = new Date(init)
    this.timezoneFixed = timezone !== undefined
    this.timezoneName = isString(timezone) ? timezone : ''
    if (timezone === undefined) {
      // Historical offsets can include seconds that getTimezoneOffset() omits.
      const d = this.date
      this.timezoneOffset = d.getTimezoneOffset()
      this.displayDate = new Date(0)
      this.displayDate.setUTCFullYear(d.getFullYear(), d.getMonth(), d.getDate())
      this.displayDate.setUTCHours(d.getHours(), d.getMinutes(), d.getSeconds(), d.getMilliseconds())
    } else {
      this.timezoneOffset = isString(timezone) ? LiquidDate.getTimezoneOffset(timezone, this.date) : timezone
      this.displayDate = new Date(this.date.getTime() - this.timezoneOffset * OneMinute)
    }
  }

  getTime () {
    return this.timezoneFixed ? this.displayDate.getTime() : this.date.getTime()
  }
  /**
   * The underlying UTC timestamp in milliseconds, unaffected by the display
   * timezone. Use this (not `getTime()`) for timezone-invariant values like
   * `%s`: `getTime()` reads `displayDate`, which is deliberately shifted by
   * the display timezone offset so wall-clock getters can delegate to Date.
   */
  dateValue () {
    return this.date.getTime()
  }
  getMilliseconds () {
    return this.displayDate.getUTCMilliseconds()
  }
  getSeconds () {
    return this.displayDate.getUTCSeconds()
  }
  getMinutes () {
    return this.displayDate.getUTCMinutes()
  }
  getHours () {
    return this.displayDate.getUTCHours()
  }
  getDay () {
    return this.displayDate.getUTCDay()
  }
  getDate () {
    return this.displayDate.getUTCDate()
  }
  getMonth () {
    return this.displayDate.getUTCMonth()
  }
  getFullYear () {
    return this.displayDate.getUTCFullYear()
  }
  toLocaleString (locale?: string, init?: any) {
    if (init?.timeZone || !this.timezoneFixed) {
      return this.date.toLocaleString(locale, init)
    }
    if (!this.DateTimeFormat && this.valid()) return this.toLocaleDateString() + ' ' + this.toLocaleTimeString()
    return this.displayDate.toLocaleString(locale, { ...init, timeZone: 'UTC' })
  }
  toLocaleTimeString (locale?: string) {
    if (!this.timezoneFixed) return this.date.toLocaleTimeString(locale)
    if (!this.DateTimeFormat && this.valid()) return this.displayDate.toISOString().slice(-13, -5)
    return this.displayDate.toLocaleTimeString(locale, { timeZone: 'UTC' })
  }
  toLocaleDateString (locale?: string) {
    if (!this.timezoneFixed) return this.date.toLocaleDateString(locale)
    if (!this.DateTimeFormat && this.valid()) return this.displayDate.toISOString().split('T')[0]
    return this.displayDate.toLocaleDateString(locale, { timeZone: 'UTC' })
  }
  getTimezoneOffset () {
    return this.timezoneOffset!
  }
  getTimeZoneName () {
    if (this.timezoneFixed) return this.timezoneName
    if (!this.DateTimeFormat) return
    return this.DateTimeFormat().resolvedOptions().timeZone
  }
  getLongMonthName () {
    return this.format({ month: 'long' }) ?? monthNames[this.getMonth()]
  }
  getShortMonthName () {
    return this.format({ month: 'short' }) ?? monthNamesShort[this.getMonth()]
  }
  getLongWeekdayName () {
    return this.format({ weekday: 'long' }) ?? dayNames[this.getDay()]
  }
  getShortWeekdayName () {
    return this.format({ weekday: 'short' }) ?? dayNamesShort[this.getDay()]
  }
  valid () {
    return !isNaN(this.getTime())
  }
  private format (options: Intl.DateTimeFormatOptions) {
    if (!this.DateTimeFormat) return
    const key = `${this.locale}|${JSON.stringify(options)}`
    let format = nameFormats.get(key)
    if (!format) {
      format = this.DateTimeFormat(this.locale, { ...options, timeZone: 'UTC' })
      if (nameFormats.size >= MAX_NAME_FORMATS) nameFormats.clear()
      nameFormats.set(key, format)
    }
    return format.format(this.displayDate)
  }

  /**
   * Create a Date object fixed to it's declared Timezone. Both
   * - 2021-08-06T02:29:00.000Z and
   * - 2021-08-06T02:29:00.000+08:00
   * will always be displayed as
   * - 2021-08-06 02:29:00
   * regardless timezoneOffset in JavaScript realm
   *
   * The implementation hack:
   * Instead of calling `.getMonth()`/`.getUTCMonth()` respect to `preserveTimezones`,
   * we create a different Date to trick strftime, it's both simpler and more performant.
   * Given that a template is expected to be parsed fewer times than rendered.
   */
  static createDateFixedToTimezone (dateString: string, locale: string): LiquidDate {
    const m = dateString.match(TIMEZONE_PATTERN)
    // representing a UTC timestamp
    if (m && m[1] === 'Z') {
      return new LiquidDate(+new Date(dateString), locale, 0)
    }
    // has a timezone specified
    if (m && m[2] && m[3] && m[4]) {
      const [, , sign, hours, minutes] = m
      const offset = (sign === '+' ? -1 : 1) * (parseInt(hours, 10) * 60 + parseInt(minutes, 10))
      return new LiquidDate(+new Date(dateString), locale, offset)
    }
    return new LiquidDate(dateString, locale)
  }
  private static getTimezoneOffset (timezoneName: string, date: Date) {
    const localDateString = formatInTimezone(date, timezoneName)
    const utcDateString = formatInTimezone(date, 'UTC')

    const localDate = new Date(localDateString)
    const utcDate = new Date(utcDateString)
    return (+utcDate - +localDate) / (60 * 1000)
  }
}
