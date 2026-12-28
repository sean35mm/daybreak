import React, { useEffect, useState } from 'react'
import { Check, ChevronLeft, ChevronRight, NotebookPen } from 'lucide-react'
import { chapterCount, loadBook, locate } from './bible'
import { Note, NoteList, placeOf } from './notes'
import { Sheet } from './sheet'

const headings = { s1: 'h2', s2: 'h3', qa: 'h3' }

// A block is [style, ...parts]. Numbers are verse numbers and strings are text, and a verse can span blocks.
// This pairs each part with its verse, or 0 for headings and introductions.
function withVerses(blocks) {
  let verse = 0
  return blocks.map(([style, ...parts]) => ({
    style,
    parts: parts.map((part) => {
      if (typeof part === 'number') verse = part
      return { part, verse: headings[style] || style === 'ms' ? 0 : verse }
    }),
  }))
}

function Block({ style, parts, marked, open }) {
  const Tag = headings[style] || 'p'
  return (
    <Tag className={style}>
      {parts.map(({ part, verse }, i) =>
        typeof part === 'number' ? (
          <sup key={i} id={`verse-${verse}`}>
            <button aria-label={`Verse ${verse}${marked(verse) ? ', has a note' : ''}`} onClick={() => open(verse)}>
              {verse}
            </button>
          </sup>
        ) : verse ? (
          <span key={i} className={marked(verse) ? 'marked' : ''} onClick={() => open(verse)}>
            {part}
          </span>
        ) : (
          part
        ),
      )}
    </Tag>
  )
}

export function Reading({ bible, today, change, notes, changeNote, addVoice, removeVoice }) {
  const { read, date } = bible
  const [picked, pick] = useState(null)
  const [attempt, retry] = useState(0)
  const [page, setPage] = useState({})
  const [listing, list] = useState(false)
  const [open, setOpen] = useState(null)
  const [target, aim] = useState(0)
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

  const ready = page.at === at
  // Coming from a note, bring its verse into view.
  useEffect(() => {
    if (!ready || listing || !target) return
    document.getElementById(`verse-${target}`)?.scrollIntoView({ block: 'center' })
    aim(0)
  }, [ready, listing, target])

  function go(n, verse = 0) {
    pick(n)
    list(false)
    aim(verse)
    window.scrollTo(0, 0)
  }
  const blocks = ready && page.blocks && withVerses(page.blocks)
  function openVerse(verse) {
    const parts = blocks.flatMap((block) => block.parts)
    const text = parts.filter((p) => p.verse === verse && typeof p.part === 'string').map((p) => p.part.trim())
    setOpen({ key: `${at}:${verse}`, quote: text.join(' ').replace(/— /g, '—') })
  }
  const place = open && placeOf(open.key)
  const sheet = open && (
    <Sheet title={place.name} close={() => setOpen(null)}>
      <Note
        note={notes[open.key]}
        verse={place.verse}
        quote={open.quote}
        change={(fields) => changeNote(open.key, open.quote, () => fields)}
        addVoice={(blob, seconds) => addVoice(open.key, open.quote, blob, seconds)}
        removeVoice={(voice) => removeVoice(open.key, open.quote, voice)}
      />
      {listing && (
        <button
          className="text-button"
          onClick={() => {
            setOpen(null)
            go(place.at, place.verse)
          }}
        >
          Read {locate(place.at).title}
        </button>
      )}
    </Sheet>
  )
  if (listing)
    return (
      <div className="reading">
        <div className="page-heading">
          <h1>My notes</h1>
          <button className="text-button" onClick={() => go(picked)}>
            Back to {title}
          </button>
        </div>
        <NoteList notes={notes} open={(key, quote) => setOpen({ key, quote })} />
        {sheet}
      </div>
    )
  const noted = Object.keys(notes).length
  return (
    <div className="reading">
      <div className="page-heading">
        <h1>{title}</h1>
        <p>{at === due ? 'Today’s chapter' : done ? 'Already read' : 'Reading ahead'}</p>
        {noted ? (
          <button
            className="text-button"
            onClick={() => {
              list(true)
              window.scrollTo(0, 0)
            }}
          >
            My notes ({noted})
          </button>
        ) : (
          <p>Tap a verse to save it or add a note.</p>
        )}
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
          {blocks ? (
            blocks.map((block, i) => (
              <Block key={i} {...block} marked={(verse) => !!notes[`${at}:${verse}`]} open={openVerse} />
            ))
          ) : (
            <p>Loading…</p>
          )}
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
          <button className="subtle" onClick={() => setOpen({ key: `${at}:0`, quote: '' })}>
            <NotebookPen /> {notes[`${at}:0`] ? 'My note on this chapter' : 'Add a note on this chapter'}
          </button>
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
      {sheet}
    </div>
  )
}
