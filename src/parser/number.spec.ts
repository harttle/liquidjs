import { scanInteger, scanNumber } from './number'

describe('parser/number', function () {
  describe('scanInteger()', function () {
    it('should stop at the first non-digit', function () {
      expect(scanInteger('12.5')).toBe(2)
      expect(scanInteger('-3px')).toBe(2)
    })
    it('should return begin if there is no integer', function () {
      expect(scanInteger('')).toBe(0)
      expect(scanInteger('-')).toBe(0)
      expect(scanInteger('.5')).toBe(0)
      expect(scanInteger('a-b', 1)).toBe(1)
    })
  })
  describe('scanNumber()', function () {
    it('should include one decimal part', function () {
      expect(scanNumber('1.5')).toBe(3)
      expect(scanNumber('-1.5px')).toBe(4)
      expect(scanNumber('1.')).toBe(2)
      expect(scanNumber('1.2.3')).toBe(3)
    })
    it('should not include range syntax', function () {
      expect(scanNumber('1..3')).toBe(1)
      expect(scanNumber('1.5..3')).toBe(3)
    })
    it('should respect begin and end', function () {
      expect(scanNumber('a 12.75', 2, 6)).toBe(6)
      expect(scanNumber('12.75', 0, 3)).toBe(3)
      expect(scanNumber('12.75', 0, 2)).toBe(2)
      expect(scanNumber('1..3', 0, 2)).toBe(2)
    })
    it('should return begin if there is no number', function () {
      expect(scanNumber('.5')).toBe(0)
      expect(scanNumber('+')).toBe(0)
      expect(scanNumber('x1', 0)).toBe(0)
    })
  })
})
