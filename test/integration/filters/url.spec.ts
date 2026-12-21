import { Liquid } from '../../../src'

describe('filters/url', () => {
  const liquid = new Liquid()
  describe('url_decode', () => {
    it('should decode %xx and +', () => {
      const html = liquid.parseAndRenderSync('{{ "%27Stop%21%27+said+Fred" | url_decode }}')
      expect(html).toEqual("'Stop!' said Fred")
    })
    it('should decode %2B to a literal plus', () => {
      const html = liquid.parseAndRenderSync('{{ "1%2B1" | url_decode }}')
      expect(html).toEqual('1+1')
    })
    it('should keep a literal plus when round-tripped through url_encode', () => {
      const html = liquid.parseAndRenderSync('{{ "a+b c" | url_encode | url_decode }}')
      expect(html).toEqual('a+b c')
    })
    it('should leave a malformed escape as written', () => {
      const html = liquid.parseAndRenderSync('{{ "%E2%9C%93+100%" | url_decode }}')
      expect(html).toEqual('✓ 100%')
    })
    it('should throw on escapes that are not valid UTF-8', () => {
      expect(() => liquid.parseAndRenderSync('{{ "caf%C3%A9%ff" | url_decode }}')).toThrow('URI malformed')
    })
  })

  describe('url_encode', () => {
    it('should encode @', () => {
      const html = liquid.parseAndRenderSync('{{ "john@liquid.com" | url_encode }}')
      expect(html).toEqual('john%40liquid.com')
    })
    it('should encode <space>', () => {
      const html = liquid.parseAndRenderSync('{{ "Tetsuro Takara" | url_encode }}')
      expect(html).toEqual('Tetsuro+Takara')
    })
  })

  describe('cgi_escape', () => {
    it('should escape CGI chars', () => {
      const html = liquid.parseAndRenderSync('{{ "!\',()*\\"!" | cgi_escape }}')
      expect(html).toEqual('%21%27%2C%28%29%2A%22%21')
    })
    it('should escape space as +', () => {
      const html = liquid.parseAndRenderSync('{{ "foo, bar; baz?" | cgi_escape }}')
      expect(html).toEqual('foo%2C+bar%3B+baz%3F')
    })
  })

  describe('uri_escape', () => {
    it('should escape unsupported chars for uri', () => {
      const html = liquid.parseAndRenderSync('{{ "https://example.com/?q=foo, \\\\bar?" | uri_escape }}')
      expect(html).toEqual('https://example.com/?q=foo,%20%5Cbar?')
    })
    it('should not escape reserved characters', () => {
      const reserved = "!#$&'()*+,/:;=?@[]"
      const html = liquid.parseAndRenderSync('{{ reserved | uri_escape }}', { reserved })
      expect(html).toEqual(reserved)
    })
  })

  describe('slugify', () => {
    describe('slugify', () => {
      it('should slugify with default mode', () => {
        const html = liquid.parseAndRenderSync('{{ "The _config.yml file" | slugify }}')
        expect(html).toEqual('the-config-yml-file')
      })

      it('should slugify with pretty mode', () => {
        const html = liquid.parseAndRenderSync('{{ "The _config.yml file" | slugify: "pretty" }}')
        expect(html).toEqual('the-_config.yml-file')
      })

      it('should slugify with ascii mode', () => {
        const html = liquid.parseAndRenderSync('{{ "The _cönfig.yml file" | slugify: "ascii" }}')
        expect(html).toEqual('the-c-nfig-yml-file')
      })

      it('should slugify with latin mode', () => {
        const html = liquid.parseAndRenderSync('{{ "The cönfig.yml file" | slugify: "latin" }}')
        expect(html).toEqual('the-config-yml-file')
      })

      it('should slugify uppercase accented characters with latin mode', () => {
        expect(liquid.parseAndRenderSync('{{ "CAFÉ Über Éclair Ça va Ñoño Æther" | slugify: "latin" }}'))
          .toEqual('cafe-uber-eclair-ca-va-nono-aether')
        expect(liquid.parseAndRenderSync('{{ "ÀÁÂÃÄÅ Æ Ç ÈÉÊË ÌÍÎÏ Ð Ñ ÒÓÔÕÖØ ÙÚÛÜ ÝŸ" | slugify: "latin" }}'))
          .toEqual('aaaaaa-ae-c-eeee-iiii-d-n-oooooo-uuuu-yy')
      })

      it('should preserve case for uppercase accented characters with latin mode and cased=true', () => {
        expect(liquid.parseAndRenderSync('{{ "CAFÉ Über Éclair Ça va Ñoño Æther" | slugify: "latin", true }}'))
          .toEqual('CAFE-Uber-Eclair-Ca-va-Nono-AEther')
        expect(liquid.parseAndRenderSync('{{ "ÀÁÂÃÄÅ Æ Ç ÈÉÊË ÌÍÎÏ Ð Ñ ÒÓÔÕÖØ ÙÚÛÜ ÝŸ" | slugify: "latin", true }}'))
          .toEqual('AAAAAA-AE-C-EEEE-IIII-D-N-OOOOOO-UUUU-YY')
      })

      it('should slugify with none mode', () => {
        const html = liquid.parseAndRenderSync('{{ "The _config.yml file" | slugify: "none" }}')
        expect(html).toEqual('the _config.yml file')
      })

      it('should slugify with invalid mode', () => {
        const html = liquid.parseAndRenderSync('{{ "The _config.yml file" | slugify: "invalid_mode" }}')
        expect(html).toEqual('the _config.yml file')
      })

      it('should slugify with empty string', () => {
        const html = liquid.parseAndRenderSync('{{ "" | slugify }}')
        expect(html).toEqual('')
      })

      it('should slugify with cased=false', () => {
        const html = liquid.parseAndRenderSync('{{ "Test String" | slugify: "pretty", false }}')
        expect(html).toEqual('test-string')
      })

      it('should slugify with cased=true', () => {
        const html = liquid.parseAndRenderSync('{{ "Test String" | slugify: "pretty", true }}')
        expect(html).toEqual('Test-String')
      })
    })
  })
})
