import { Template, ValueToken, TopLevelToken, Liquid, Tag, assert, evalToken, Hash, Emitter, TagToken, Context } from '..'
import { BlockMode, createScope, Scope } from '../context'
import { Parser } from '../parser'
import { Argument, Arguments, PartialScope } from '../template'
import { isString, isValueToken } from '../util'
import { parseFilePath, renderFilePath, ParsedFileName } from './render'

export default class extends Tag {
  private file: ParsedFileName
  private currentFile?: string
  private withVar?: ValueToken
  private withAlias?: string
  private hash: Hash
  constructor (token: TagToken, remainTokens: TopLevelToken[], liquid: Liquid, parser: Parser) {
    super(token, remainTokens, liquid)
    const { tokenizer } = token
    this.file = parseFilePath(tokenizer, this.liquid, parser)
    this.currentFile = token.file

    const begin = tokenizer.p
    const withStr = tokenizer.readIdentifier()
    if (withStr.content === 'with') {
      tokenizer.skipBlank()
      if (tokenizer.peek() !== ':') {
        this.withVar = tokenizer.readValue()
        if (this.withVar) this.withAlias = this.readAlias(tokenizer)
      } else tokenizer.p = begin
    } else tokenizer.p = begin

    this.hash = new Hash(tokenizer, liquid.options.jekyllInclude || liquid.options.keyValueSeparator)
  }
  private readAlias (tokenizer: TagToken['tokenizer']): string | undefined {
    const begin = tokenizer.p
    if (tokenizer.readIdentifier().content === 'as') {
      tokenizer.skipBlank()
      // can be normal key/value pair, like "as: true"
      const alias = tokenizer.peek() === ':' ? '' : tokenizer.readIdentifier().content
      if (alias) return alias
    }
    tokenizer.p = begin
  }
  * render (ctx: Context, emitter: Emitter): Generator<unknown, void, unknown> {
    const { liquid, hash, withVar, withAlias } = this
    const { renderer } = liquid
    const filepath = (yield renderFilePath(this.file, ctx, liquid)) as string
    assert(filepath, () => `illegal file path "${filepath}"`)

    const saved = ctx.saveRegister('blocks', 'blockMode')
    ctx.setRegister('blocks', {})
    ctx.setRegister('blockMode', BlockMode.OUTPUT)
    const scope = createScope((yield hash.render(ctx)) as Scope)
    if (withVar) scope[withAlias || filepath] = yield evalToken(withVar, ctx)
    const templates = (yield liquid._parsePartialFile(filepath, ctx.sync, this.currentFile)) as Template[]
    ctx.push(ctx.opts.jekyllInclude ? createScope({ include: scope }) : scope)
    yield renderer.renderTemplates(templates, ctx, emitter)
    ctx.pop()
    ctx.restoreRegister(saved)
  }

  public * children (partials: boolean, sync: boolean): Generator<unknown, Template[]> {
    if (partials && isString(this.file)) {
      return (yield this.liquid._parsePartialFile(this.file, sync, this.currentFile)) as Template[]
    }
    return []
  }

  public partialScope (): PartialScope | undefined {
    if (isString(this.file)) {
      let names: Array<string | [string, Argument]>

      if (this.liquid.options.jekyllInclude) {
        names = ['include']
      } else {
        names = Object.keys(this.hash.hash)
        if (this.withVar) {
          names.push([this.withAlias || this.file, this.withVar])
        }
      }

      return { name: this.file, isolated: false, scope: names }
    }
  }

  public * arguments (): Arguments {
    yield * Object.values(this.hash.hash).filter(isValueToken)

    if (isValueToken(this.file)) {
      yield this.file
    }

    if (isValueToken(this.withVar)) {
      yield this.withVar
    }
  }
}
