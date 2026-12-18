import { NUMBER, SIGN, getType } from '../util/character'

/**
 * Find the end of the optionally signed integer at `begin`
 *
 * @returns the end position, or `begin` if there's no integer
 */
export function scanInteger (input: string, begin = 0, end = input.length): number {
  const digits = begin < end && getType(input.charCodeAt(begin)) & SIGN ? begin + 1 : begin
  let p = digits
  while (p < end && getType(input.charCodeAt(p)) & NUMBER) p++
  return p > digits ? p : begin
}
