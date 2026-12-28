import React, { useEffect, useRef, useState } from 'react'
import { Mic, Pause, Play, Square, Trash2 } from 'lucide-react'
import { locate } from './bible'
import { format, pad } from './reset'
import { getVoice } from './voice'

const time = (seconds) => `${Math.floor(seconds / 60)}:${pad(seconds % 60)}`

// Notes are kept under "chapter:verse", where verse 0 means the whole chapter.
export function placeOf(key) {
  const [at, verse] = key.split(':').map(Number)
  return { at, verse, name: locate(at).title + (verse ? `:${verse}` : '') }
}

let playing = null
function Voice({ voice, remove }) {
  const [audio, setAudio] = useState(null)
  const [on, setOn] = useState(false)
  // Loaded up front, because iPhones only allow play() directly from a tap.
  useEffect(() => {
    let live = true
    let player
    getVoice(voice.id)
      .catch(() => null)
      .then((blob) => {
        if (!live) return
        if (!blob) return setAudio(false)
        player = new Audio(URL.createObjectURL(blob))
        player.onplay = () => setOn(true)
        player.onpause = player.onended = () => setOn(false)
        setAudio(player)
      })
    return () => {
      live = false
      if (!player) return
      player.pause()
      URL.revokeObjectURL(player.src)
    }
  }, [voice.id])
  function toggle() {
    if (on) return audio.pause()
    playing?.pause()
    playing = audio
    audio.play().catch(() => setAudio(false))
  }
  return (
    <div className="voice">
      <button className="round" disabled={!audio} aria-label={on ? 'Pause' : 'Play voice note'} onClick={toggle}>
        {on ? <Pause /> : <Play />}
      </button>
      <span>
        {audio === false ? 'This recording can’t be played' : `Voice note, ${time(voice.seconds)}`}
        <small>{format(voice.date)}</small>
      </span>
      <button className="round" aria-label="Delete voice note" onClick={() => confirm('Delete this voice note?') && remove()}>
        <Trash2 />
      </button>
    </div>
  )
}

function Recorder({ add }) {
  const [step, setStep] = useState('idle')
  const [seconds, setSeconds] = useState(0)
  const [problem, setProblem] = useState('')
  const stream = useRef(null)
  const stop = useRef(null)
  const closed = useRef(false)

  function release() {
    stream.current?.getTracks().forEach((track) => track.stop())
    stream.current = null
  }
  // Closing the note or leaving the app saves what's been recorded so far.
  useEffect(() => {
    function leave() {
      if (stop.current) stop.current()
      else if (stream.current) {
        release()
        setStep('idle')
      }
    }
    const hide = () => document.hidden && leave()
    document.addEventListener('visibilitychange', hide)
    return () => {
      document.removeEventListener('visibilitychange', hide)
      closed.current = true
      leave()
    }
  }, [])

  async function openMic() {
    setProblem('')
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder)
      return setProblem('This browser can’t record. You can still write your note.')
    setStep('asking')
    try {
      stream.current = await navigator.mediaDevices.getUserMedia({ audio: true })
      if (closed.current) return release()
      setStep('ready')
    } catch (error) {
      setStep('idle')
      setProblem(
        error.name === 'NotAllowedError'
          ? 'Daybreak needs the microphone to record. Try again and tap Allow.'
          : 'Couldn’t open the microphone. Try again.',
      )
    }
  }

  // iOS 27 goes silent unless start() runs directly in a tap, so opening the mic is a separate step.
  // https://bugs.webkit.org/show_bug.cgi?id=325916
  function record() {
    const type = ['audio/webm;codecs=opus', 'audio/mp4'].find((t) => MediaRecorder.isTypeSupported(t))
    const recorder = new MediaRecorder(stream.current, { mimeType: type, audioBitsPerSecond: 32000 })
    const chunks = []
    const began = Date.now()
    let heard = began
    let ended = 0
    let until = 0
    let saved = false
    async function finish() {
      if (saved) return
      saved = true
      clearInterval(timer)
      stop.current = null
      release()
      const length = Math.max(1, Math.round(((until || heard) - began) / 1000))
      try {
        if (!chunks.length) throw new Error('Nothing recorded')
        await add(new Blob(chunks, { type: recorder.mimeType }), length)
        if (!ended) setProblem('The microphone cut out. Everything up to then is saved.')
      } catch {
        setProblem('That recording didn’t save. Try again.')
      }
      setStep('idle')
    }
    recorder.ondataavailable = (e) => {
      if (!e.data.size) return
      chunks.push(e.data)
      heard = Date.now()
    }
    recorder.onstop = finish
    function end() {
      setStep('saving')
      until ||= ended || heard
      if (recorder.state !== 'inactive') recorder.stop()
      // Some iPhones never report that recording stopped.
      setTimeout(finish, 3000)
    }
    stop.current = () => {
      ended ||= Date.now()
      end()
    }
    const timer = setInterval(() => {
      setSeconds(Math.floor((Date.now() - began) / 1000))
      if (Date.now() - heard > 10000) end()
    }, 250)
    recorder.start(1000)
    setSeconds(0)
    setStep('recording')
  }

  return (
    <>
      {step === 'recording' ? (
        <button className="subtle recording" onClick={() => stop.current?.()}>
          <Square /> Stop and save <span>{time(seconds)}</span>
        </button>
      ) : step === 'ready' ? (
        <button className="subtle" onClick={record}>
          <i className="dot" /> Start recording
        </button>
      ) : (
        <button className="subtle" disabled={step !== 'idle'} onClick={openMic}>
          <Mic /> {step === 'saving' ? 'Saving…' : 'Add a voice note'}
        </button>
      )}
      {problem && <p role="alert">{problem}</p>}
    </>
  )
}

export function Note({ note, verse, quote, change, addVoice, removeVoice }) {
  return (
    <>
      {quote && <blockquote>{quote}</blockquote>}
      {verse > 0 && (
        <label className="mark">
          <input type="checkbox" checked={!!note?.saved} onChange={(e) => change({ saved: e.target.checked })} />
          Save this verse
        </label>
      )}
      <label>
        My note
        <textarea
          rows="4"
          placeholder="What stood out?"
          value={note?.text || ''}
          onChange={(e) => change({ text: e.target.value })}
        />
      </label>
      {note?.voices.map((voice) => (
        <Voice key={voice.id} voice={voice} remove={() => removeVoice(voice.id)} />
      ))}
      <Recorder add={addVoice} />
    </>
  )
}

// The latest chapter comes first, with its verses in order.
export function NoteList({ notes, open }) {
  const list = Object.entries(notes)
    .map(([key, note]) => ({ key, ...note, ...placeOf(key) }))
    .sort((a, b) => b.at - a.at || a.verse - b.verse)
  return (
    <div className="notes">
      {list.map(({ key, name, quote, text, voices }) => (
        <button key={key} onClick={() => open(key, quote)}>
          <strong>{name}</strong>
          {quote && <q>{quote}</q>}
          {text && <span>{text}</span>}
          {voices.length > 0 && (
            <small>
              <Mic /> {voices.map((voice) => time(voice.seconds)).join(', ')}
            </small>
          )}
        </button>
      ))}
      {!list.length && <p>Tap a verse while you read to save it or add a note.</p>}
    </div>
  )
}
