import { MapFS } from './map-fs'

describe('MapFS', () => {
  const fs = new MapFS({})
  describe('#resolve()', () => {
    it('should resolve relative file paths', () => {
      expect(fs.resolve('foo/bar', 'coo', '')).toEqual('foo/bar/coo')
    })
    it('should resolve to parent', () => {
      expect(fs.resolve('foo/bar', '../coo', '')).toEqual('foo/coo')
    })
    it('should resolve to root', () => {
      expect(fs.resolve('foo/bar', '../../coo', '')).toEqual('coo')
    })
    it('should resolve exceeding root', () => {
      expect(fs.resolve('foo/bar', '../../../coo', '')).toEqual('coo')
    })
    it('should resolve from absolute path', () => {
      expect(fs.resolve('/foo/bar', '../../coo', '')).toEqual('/coo')
    })
    it('should resolve exceeding root from absolute path', () => {
      expect(fs.resolve('/foo/bar', '../../../coo', '')).toEqual('/coo')
    })
    it('should resolve from invalid path', () => {
      expect(fs.resolve('foo//bar', '../coo', '')).toEqual('foo/coo')
    })
    it('should resolve current path', () => {
      expect(fs.resolve('foo/bar', '.././coo', '')).toEqual('foo/coo')
    })
    it('should resolve invalid path', () => {
      expect(fs.resolve('foo/bar', '..//coo', '')).toEqual('foo/coo')
    })
    it('should add extname when absent', () => {
      expect(fs.resolve('foo/bar', 'coo', '.html')).toEqual('foo/bar/coo.html')
    })
    it('should not add extname when already present', () => {
      expect(fs.resolve('foo/bar', 'coo.html', '.html')).toEqual('foo/bar/coo.html')
    })
  })
  describe('#.readFileSync()', () => {
    it('should throw if not exist', () => {
      expect(() => fs.readFileSync('foo/bar')).toThrow('NOENT: foo/bar')
    })
  })
})
