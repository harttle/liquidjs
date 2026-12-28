/**
 * Base64 related filters
 *
 * Implements base64_encode, base64_decode, base64_url_safe_encode and
 * base64_url_safe_decode filters for Shopify compatibility
 */

import { FilterImpl } from '../template'
import { stringify, assert } from '../util'
import { base64Encode, base64Decode } from './base64-impl'

export function base64_encode (this: FilterImpl, value: string | Buffer): string {
  if (typeof Buffer !== 'undefined' && Buffer.isBuffer(value)) {
    this.context.memoryLimit.use(value.byteLength)
    return value.toString('base64')
  }
  const str = stringify(value)
  this.context.memoryLimit.use(str.length)
  return base64Encode(str)
}

export function base64_decode (this: FilterImpl, value: string): string {
  const str = stringify(value)
  this.context.memoryLimit.use(str.length)
  assert(isBase64(str), 'invalid base64 provided to base64_decode')
  return base64Decode(str)
}

export function base64_url_safe_encode (this: FilterImpl, value: string | Buffer): string {
  return base64_encode.call(this, value).replace(/\+/g, '-').replace(/\//g, '_')
}

export function base64_url_safe_decode (this: FilterImpl, value: string): string {
  const str = stringify(value)
  this.context.memoryLimit.use(str.length)
  const standard = str.replace(/-/g, '+').replace(/_/g, '/')
  assert(isBase64(standard), 'invalid base64 provided to base64_url_safe_decode')
  return base64Decode(standard)
}

function isBase64 (str: string): boolean {
  str = str.replace(/[\t\n\f\r ]/g, '')
  if (str.length % 4 === 0) str = str.replace(/==?$/, '')
  return str.length % 4 !== 1 && /^[A-Za-z0-9+/]*$/.test(str)
}
