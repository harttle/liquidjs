import { NUMBER, SIGN, getType } from '../util/character'

function scanDigits (input: string, begin: number, end: number): number {
  while (begin < end && getType(input.charCodeAt(begin)) & NUMBER) begin++
  return begin
}

/**
 * Find the end of the optionally signed integer at `begin`
 *
 * @returns the end position, or `begin` if there's no integer
 */
export function scanInteger (input: string, begin = 0, end = input.length): number {
  const digits = begin < end && getType(input.charCodeAt(begin)) & SIGN ? begin + 1 : begin
  const p = scanDigits(input, digits, end)
  return p > digits ? p : begin
}

/**
 * Find the end of the optionally signed integer or decimal at `begin`
 *
 * @returns the end position, or `begin` if there's no number
 */
export function scanNumber (input: string, begin = 0, end = input.length): number {
  const p = scanInteger(input, begin, end)
  if (p === begin || p >= end || input[p] !== '.') return p
  if (p + 1 < end && input[p + 1] === '.') return p // range syntax
  return scanDigits(input, p + 1, end)
}
