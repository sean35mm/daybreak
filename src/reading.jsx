import React, { useEffect, useState } from 'react'
import { Check, ChevronLeft, ChevronRight } from 'lucide-react'
import { chapterCount, loadBook, locate } from './bible'

const headings = { s1: 'h2', s2: 'h3', qa: 'h3' }

// A block is [style, ...parts]. Numbers are verse numbers and strings are text.
function Block({ block: [style, ...parts] }) {
  const Tag = headings[style] || 'p'
  return <Tag className={style}>{parts.map((p, i) => (typeof p === 'number' ? <sup key={i}>{p}</sup> : p))}</Tag>
}

export function Reading({ bible, today, change }) {
  const { read, date } = bible
  const [picked, pick] = useState(null)
  const [attempt, retry] = useState(0)
  const [page, setPage] = useState({})
  // A chapter finished today stays up as today's chapter. The next one takes over tomorrow.
  const doneToday = date === today
  const due = Math.min(doneToday ? read - 1 : read, chapterCount - 1)
  const at = picked ?? due
  const { id, chapter, last, title } = locate(at)
  const done = at < read

  useEffect(() => pick(null), [today])
  useEffect(() => {
    let live = true
    loadBook(id).then(
      (book) => live && setPage({ at, blocks: book[chapter] }),
      () => live && setPage({ at, failed: true }),
    )
    // Have the next book ready in case tomorrow's chapter is opened offline.
    if (last && at + 1 < chapterCount) loadBook(locate(at + 1).id).catch(() => {})
    return () => {
      live = false
    }
  }, [at, attempt])

  function go(n) {
    pick(n)
    window.scrollTo(0, 0)
  }
  const ready = page.at === at
  return (
    <div className="reading">
      <div className="page-heading">
        <h1>{title}</h1>
        <p>{at === due ? 'Today’s chapter' : done ? 'Already read' : 'Reading ahead'}</p>
      </div>
      {ready && page.failed ? (
        <div className="stack">
          <p role="alert">Couldn’t load {title}. Check your connection and try again.</p>
          <button className="subtle" onClick={() => retry(attempt + 1)}>
            Try again
          </button>
        </div>
      ) : (
        <article className="reader" aria-busy={!ready}>
          {ready ? page.blocks.map((block, i) => <Block key={i} block={block} />) : <p>Loading…</p>}
        </article>
      )}
      {ready && page.blocks && (
        <div className="stack">
          {done ? (
            <p className="hint">
              <Check />
              {at === due && doneToday && read < chapterCount
                ? `Done for today. ${locate(read).title} is next.`
                : 'Read'}
            </p>
          ) : (
            <button className="primary" onClick={() => change({ read: read + 1, date: today })}>
              Mark as read
            </button>
          )}
          <div className="actions">
            <button className="subtle" disabled={!at} onClick={() => go(at - 1)}>
              <ChevronLeft /> Previous
            </button>
            <button className="subtle" disabled={!done || at + 1 === chapterCount} onClick={() => go(at + 1)}>
              Next <ChevronRight />
            </button>
          </div>
          {at === read - 1 && (
            <button className="text-button" onClick={() => change({ read: at, date: '' })}>
              Mark as unread
            </button>
          )}
          <small>
            {read.toLocaleString()} of {chapterCount.toLocaleString()} chapters read
            <br />
            Berean Standard Bible, public domain
          </small>
        </div>
      )}
    </div>
  )
}
