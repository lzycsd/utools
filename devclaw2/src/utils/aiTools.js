import {
  formatJs,
  formatCss,
  formatXml,
  formatSql,
  formatHtml,
  formatSimple,
  formatBrace,
  arabicToFinancial,
  financialToArabic,
  detectFinancialType
} from './formatters.js'
import { handleJsonAction } from './jsonTools.js'

function toBase64(text) {
  return btoa(unescape(encodeURIComponent(text)))
}

function fromBase64(text) {
  return decodeURIComponent(escape(atob(text)))
}

function formatDateInfo(ms) {
  const date = new Date(ms)
  const pad = (n) => String(n).padStart(2, '0')
  return {
    seconds: Math.floor(ms / 1000),
    milliseconds: ms,
    localTime: `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`,
    utcTime: date.toUTCString()
  }
}

function errorMessage(error) {
  return error && error.message ? error.message : String(error)
}

const FORMAT_HANDLERS = {
  js: (code, mode) => formatJs(code, mode),
  css: (code, mode) => formatCss(code, mode),
  xml: (code, mode) => formatXml(code, mode),
  sql: (code, mode) => formatSql(code, mode),
  html: (code, mode) => formatHtml(code, mode),
  python: (code) => formatSimple(code),
  ruby: (code) => formatSimple(code),
  perl: (code) => formatBrace(code),
  csharp: (code) => formatBrace(code),
  java: (code) => formatBrace(code),
  c: (code) => formatBrace(code),
  php: (code) => formatBrace(code),
  vbscript: (code) => formatBrace(code)
}

const JSON_CONVERT_MODES = ['toCsv', 'fromCsv', 'toXml', 'fromXml', 'toYaml', 'fromYaml', 'toExcel', 'fromExcel', 'escape', 'unescape']

export function registerAiTools() {
  if (typeof window === 'undefined' || !window.utools || typeof window.utools.registerTool !== 'function') return
  const utools = window.utools

  utools.registerTool('convert_case', (params) => {
    const text = params && params.text !== null && params.text !== undefined ? String(params.text) : ''
    const mode = params && params.mode
    if (mode === 'upper') return { result: text.toUpperCase() }
    if (mode === 'lower') return { result: text.toLowerCase() }
    if (mode === 'capitalize') {
      return {
        result: text.split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(' ')
      }
    }
    if (mode === 'financial') {
      const result = arabicToFinancial(text)
      if (result === null) throw new Error('无法转换为财务大写：请输入有效的阿拉伯数字金额')
      return { result }
    }
    if (mode === 'arabic') {
      if (detectFinancialType(text) !== 'financial') {
        throw new Error('无法识别为财务大写金额：请输入包含壹、贰、叁等财务大写字符的金额')
      }
      const result = financialToArabic(text)
      if (result === null) throw new Error('财务大写格式无法识别：' + text)
      return { result }
    }
    throw new Error('不支持的转换模式：' + mode + '，可选值：upper、lower、capitalize、financial、arabic')
  })

  utools.registerTool('format_json', (params) => {
    const text = params && params.text !== null && params.text !== undefined ? String(params.text) : ''
    const mode = params && params.mode ? params.mode : 'format'
    if (mode === 'validate') {
      try {
        JSON.parse(text)
        return { valid: true, message: 'JSON 格式正确' }
      } catch (error) {
        return { valid: false, message: 'JSON 格式错误：' + errorMessage(error) }
      }
    }
    if (mode !== 'format' && mode !== 'minify') {
      throw new Error('不支持的 JSON 处理模式：' + mode + '，可选值：format、minify、validate')
    }
    let parsed
    try {
      parsed = JSON.parse(text)
    } catch (error) {
      throw new Error('JSON 解析失败：' + errorMessage(error))
    }
    return { result: mode === 'minify' ? JSON.stringify(parsed) : JSON.stringify(parsed, null, 2) }
  })

  utools.registerTool('format_code', (params) => {
    const code = params && params.code !== null && params.code !== undefined ? String(params.code) : ''
    const language = params && params.language ? String(params.language).toLowerCase() : ''
    const mode = params && params.mode ? String(params.mode) : 'format'
    if (!code) throw new Error('请输入要处理的代码')
    const handler = FORMAT_HANDLERS[language]
    if (!handler) {
      throw new Error('不支持的代码语言：' + language + '，可选值：' + Object.keys(FORMAT_HANDLERS).join('、'))
    }
    if (mode !== 'format' && mode !== 'minify') {
      throw new Error('不支持的处理模式：' + mode + '，可选值：format、minify')
    }
    try {
      return { result: handler(code, mode) }
    } catch (error) {
      throw new Error('代码格式化失败：' + errorMessage(error))
    }
  })

  utools.registerTool('json_convert', (params) => {
    const text = params && params.text !== null && params.text !== undefined ? String(params.text) : ''
    const mode = params && params.mode ? String(params.mode) : ''
    if (!JSON_CONVERT_MODES.includes(mode)) {
      throw new Error('不支持的转换模式：' + mode + '，可选值：' + JSON_CONVERT_MODES.join('、'))
    }
    try {
      return { result: handleJsonAction(mode, text) }
    } catch (error) {
      throw new Error('JSON 转换失败：' + errorMessage(error))
    }
  })

  utools.registerTool('base64_codec', (params) => {
    const text = params && params.text !== null && params.text !== undefined ? String(params.text) : ''
    const mode = params && params.mode
    if (mode !== 'encode' && mode !== 'decode') {
      throw new Error('不支持的处理模式：' + mode + '，可选值：encode、decode')
    }
    try {
      return { result: mode === 'encode' ? toBase64(text) : fromBase64(text) }
    } catch (error) {
      throw new Error('Base64 处理失败：' + errorMessage(error) + '，请检查输入是否为有效的 Base64 内容')
    }
  })

  utools.registerTool('convert_timestamp', (params) => {
    const raw = params && params.value !== null && params.value !== undefined ? String(params.value).trim() : ''
    if (!raw) throw new Error('请输入时间戳或日期时间字符串')
    if (/^\d{10,13}$/.test(raw)) {
      const ms = raw.length === 10 ? Number(raw) * 1000 : Number(raw)
      return formatDateInfo(ms)
    }
    const date = new Date(raw)
    if (isNaN(date.getTime())) throw new Error('无法识别输入：' + raw)
    return formatDateInfo(date.getTime())
  })
}
