import { Fragment } from 'react'
import termsSource from '../../data/termsAndConditions.md?raw'

function InlineText({ text }: { text: string }) {
  return <>{text.split('**').map((part, index) => index % 2
    ? <strong key={index}>{part}</strong>
    : <Fragment key={index}>{part}</Fragment>)}</>
}

function tableCells(line: string) {
  return line.trim().replace(/^\||\|$/g, '').split('|').map((cell) => cell.trim())
}

export function TermsAndConditionsContent() {
  const blocks = termsSource.replace(/^# Terms and Conditions\s*/, '').trim().split(/\r?\n\s*\r?\n/)

  return (
    <div className="terms-policy-copy">
      {blocks.map((block, index) => {
        const lines = block.split(/\r?\n/)
        const first = lines[0]
        if (first.startsWith('### ')) return <h4 key={index}><InlineText text={first.slice(4)} /></h4>
        if (first.startsWith('## ')) return <h3 key={index}><InlineText text={first.slice(3)} /></h3>
        if (first.startsWith('- ')) {
          return <ul key={index}>{lines.map((line) => <li key={line}><InlineText text={line.slice(2)} /></li>)}</ul>
        }
        if (first.startsWith('|')) {
          return (
            <div className="terms-table-wrap" key={index}>
              <table>
                <thead><tr>{tableCells(first).map((cell) => <th key={cell} scope="col"><InlineText text={cell} /></th>)}</tr></thead>
                <tbody>{lines.slice(2).map((line) => (
                  <tr key={line}>{tableCells(line).map((cell, cellIndex) => <td key={cellIndex}><InlineText text={cell} /></td>)}</tr>
                ))}</tbody>
              </table>
            </div>
          )
        }
        return <p key={index}><InlineText text={lines.map((line) => line.trimEnd()).join('\n')} /></p>
      })}
    </div>
  )
}
