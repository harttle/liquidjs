import { test, liquid } from '../../stub/render'

describe('filters/math', function () {
  describe('abs', function () {
    it('should return 3 for -3', () => test('{{ -3 | abs }}', '3'))
    it('should return 2 for arr[0]', () => test('{{ arr[0] | abs }}', { arr: [-2, 'a'] }, '2'))
    it('should return convert string', () => test('{{ "-3" | abs }}', '3'))
  })
  describe('at_least', function () {
    it('{{4 | at_least: 5}} == 5', () => test('{{ 4 | at_least: 5 }}', '5'))
    it('{{4 | at_least: 3}} == 4', () => test('{{ 4 | at_least: 3 }}', '4'))
  })
  describe('at_most', function () {
    it('{{4 | at_most: 5}} == 4', () => test('{{ 4 | at_most: 5 }}', '4'))
    it('{{4 | at_most: 3}} == 3', () => test('{{ 4 | at_most: 3 }}', '3'))
  })
  describe('ceil', function () {
    it('should return "2" for 1.2', () => test('{{ 1.2 | ceil }}', '2'))
    it('should return "2" for 2.0', () => test('{{ 2.0 | ceil }}', '2'))
    it('should return "4" for 3.5', () => test('{{ "3.5" | ceil }}', '4'))
    it('should return "184" for 183.357', () => test('{{ 183.357 | ceil }}', '184'))
    it('should use the integer prefix of a decimal prefix', () => test('{{ "4.2kg" | ceil }}', '4'))
  })
  describe('divided_by', function () {
    it('should return 2 for 4,2', () => test('{{4 | divided_by: 2}}', '2'))
    it('should return 4 for 16,4', () => test('{{16 | divided_by: 4}}', '4'))
    it('should return 1 for 5,3', () => test('{{5 | divided_by: 3}}', (5 / 3).toString()))
    it('should support integer arithmetic', () => test('{{5 | divided_by: 3, true}}', '1'))
    it('should floor the result in integer arithmetic', () => test('{{ -5 | divided_by: 3, true}}', '-2'))
    it('should convert string to number', () => test('{{"6" | divided_by: "3"}}', '2'))
  })
  describe('floor', function () {
    it('should return "1" for 1.2', () => test('{{ 1.2 | floor }}', '1'))
    it('should return "2" for 2.0', () => test('{{ 2.0 | floor }}', '2'))
    it('should return "183" for 183.357', () => test('{{ 183.357 | floor }}', '183'))
    it('should return "3" for 3.5', () => test('{{ "3.5" | floor }}', '3'))
  })
  describe('minus', function () {
    it('should return "2" for 4,2', () => test('{{ 4 | minus: 2 }}', '2'))
    it('should return "12" for 16,4', () => test('{{ 16 | minus: 4 }}', '12'))
    it('should return "171.357" for 183.357,12',
      () => test('{{ 183.357 | minus: 12 }}', '171.357'))
    it('should convert first arg as number', () => test('{{ "4" | minus: 1 }}', '3'))
    it('should convert both args as number', () => test('{{ "4" | minus: "1" }}', '3'))
    it('should use numeric prefixes like Ruby Liquid', () => test('{{ "3 items" | minus: 1 }}', '2'))
  })
  describe('modulo', function () {
    it('should return "1" for 3,2', () => test('{{ 3 | modulo: 2 }}', '1'))
    it('should return "3" for 24,7', () => test('{{ 24 | modulo: 7 }}', '3'))
    it('should return "3.357" for 183.357,12', async () => {
      const html = await liquid.parseAndRender('{{ 183.357 | modulo: 12 }}')
      expect(Number(html)).toBeCloseTo(3.357, 3)
    })
    it('should convert string', () => test('{{ "24" | modulo: "7" }}', '3'))
    it('should follow divisor sign for negative dividend', () => test('{{ -7 | modulo: 3 }}', '2'))
    it('should follow divisor sign for negative divisor', () => test('{{ 7 | modulo: -3 }}', '-2'))
    it('should follow divisor sign for negative float', () => test('{{ -4.5 | modulo: 3 }}', '1.5'))
    it('should use the integer prefix of a decimal prefix', () => test('{{ "7.5x" | modulo: 2 }}', '1'))
  })
  describe('plus', function () {
    it('should return "6" for 4,2', () => test('{{ 4 | plus: 2 }}', '6'))
    it('should return "20" for 16,4', () => test('{{ 16 | plus: 4 }}', '20'))
    it('should return "195.357" for 183.357,12',
      () => test('{{ 183.357 | plus: 12 }}', '195.357'))
    it('should convert first arg to number', () => test('{{ "4" | plus: 2 }}', '6'))
    it('should convert both args to numbers', () => test('{{ "4" | plus: "2" }}', '6'))
    it('should convert invalid string to 0', () => test('{{ "abc" | plus: "2" }}', '2'))
    it('should use numeric prefixes like Ruby Liquid', () => test('{{ "10px" | plus: 5 }}', '15'))
    it('should not parse hexadecimal string prefixes', () => test('{{ "0x10" | plus: 0 }}', '0'))
    it('should use the integer prefix of a decimal prefix', () => test('{{ "3.5px" | plus: 0 }}', '3'))
    it('should support variable', () => test('{{ 4 | plus: b }}', { b: 2 }, '6'))
  })

  describe('round', function () {
    it('should return "1" for 1.2', () => test('{{1.2|round}}', '1'))
    it('should return "3" for 2.7', () => test('{{2.7|round}}', '3'))
    it('should return "-3" for -2.5 (away from zero)', () => test('{{num|round}}', { num: -2.5 }, '-3'))
    it('should return "-2" for -2.49 (closest integer)', () => test('{{num|round}}', { num: -2.49 }, '-2'))
    it('should return "183.36" for 183.357,2',
      () => test('{{183.357|round: 2}}', '183.36'))
    it('should convert string to number', () => test('{{"2.7"|round}}', '3'))
    it('should use the integer prefix of a decimal prefix', () => test('{{ "2.5 apples" | round }}', '2'))
    it('odd number 1.005 should round correctly', () => test('{{1.005|round:2}}', '1.01'))
    it('odd number -1.005 should round correctly', () => test('{{num|round:2}}', { num: -1.005 }, '-1.01'))
    it('odd number 9.075 should round correctly', () => test('{{9.075|round:2}}', '9.08'))
    it('odd number -9.075 should round correctly', () => test('{{num|round:2}}', { num: -9.075 }, '-9.08'))
    it('should not change integers beyond 2^50', () => {
      return test('{{ a | round }},{{ b | round }},{{ c | round }}', { a: 1700000000000000, b: 4503599627370496, c: 9007199254740991 }, '1700000000000000,4503599627370496,9007199254740991')
    })
    it('should not change integers beyond 2^53', () => test('{{ num | round }}', { num: 1e21 }, '1e+21'))
    it('should keep negative large integers', () => test('{{ num | round }}', { num: -4503599627370497 }, '-4503599627370497'))
    it('should keep existing decimals of large numbers', () => test('{{ num | round: 6 }}', { num: 1700000000.123456 }, '1700000000.123456'))
    it('should keep a number that has fewer decimals than requested', () => test('{{ 1.5 | round: 20 }}', '1.5'))
    it('should round large numbers by decimal digits', () => test('{{ num | round: 2 }}', { num: 1700000000.125 }, '1700000000.13'))
    it('should round negative numbers away from zero', () => test('{{ num | round: 1 }}', { num: -1700000000.25 }, '-1700000000.3'))
    it('should round to tens for negative digits', () => test('{{ 1234 | round: -2 }}', '1200'))
    it('should round half away from zero for negative digits', () => test('{{ num | round: -1 }}', { num: -15 }, '-20'))
    it('should keep Infinity', () => test('{{ num | round: 2 }}', { num: Infinity }, 'Infinity'))
  })
  describe('times', function () {
    it('should return "6" for 3,2', () => test('{{ 3 | times: 2 }}', '6'))
    it('should return "168" for 24,7', () => test('{{ 24 | times: 7 }}', '168'))
    it('should return "2200.284" for 183.357,12',
      () => test('{{ 183.357 | times: 12 }}', '2200.284'))
    it('should convert string to number', () => test('{{ "24" | times: "7" }}', '168'))
    it('should use numeric prefixes like Ruby Liquid', () => test('{{ "16px" | times: 2 }}', '32'))
    it('should use the integer prefix of a decimal prefix', () => test('{{ "3.5px" | times: 2 }}', '6'))
  })
})
