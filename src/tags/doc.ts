import { Liquid, TopLevelToken, TagToken, Tag } from '..'
import { assertEmpty, isTagToken } from '../util'

export default class extends Tag {
  static raw = true
  constructor (tagToken: TagToken, remainTokens: TopLevelToken[], liquid: Liquid) {
    super(tagToken, remainTokens, liquid)
    assertEmpty(tagToken.args)
    while (remainTokens.length) {
      const token = remainTokens.shift()!
      if (isTagToken(token) && token.name === 'enddoc') return
    }
    throw new Error(`tag ${tagToken.getText()} not closed`)
  }
  render () {}
}
