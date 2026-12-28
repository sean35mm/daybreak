import React, { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  BookOpen,
  ChartNoAxesColumn,
  Check,
  ChevronLeft,
  ChevronRight,
  Flag,
  NotebookPen,
  Settings,
  Sun,
  X,
} from 'lucide-react'
import '@fontsource-variable/instrument-sans'
import './style.css'
import {
  challenges,
  clock,
  dayLabel,
  format,
  formatWorkout,
  fresh,
  habits,
  listHabits,
  localDate,
  missed,
  nextWorkout,
  pad,
  parseBackup,
  rotatingWorkouts,
  score,
  shift,
  shownHabits,
  storageKey,
} from './reset'
import {
  ChallengeLog,
  ChooseHabits,
  Debrief,
  Excuses,
  HabitLog,
  Plan,
  Preferences,
  Progress,
  Recovery,
  Reflection,
  WorkoutPicker,
  Write,
} from './journal'
import { Reading } from './reading'
import { chapterCount, locate } from './bible'
import { Sheet } from './sheet'
import { deleteVoice, putVoice } from './voice'

const tabs = [
  ['Today', Sun],
  ['Reading', BookOpen],
  ['Challenges', Flag],
  ['Progress', ChartNoAxesColumn],
  ['My plan', NotebookPen],
]

function ChallengeCard({ week, completed, open }) {
  const challenge = challenges[week]
  return (
    <section className={`challenge card ${completed ? 'complete' : ''}`}>
      <p className="kicker">
        Week {week + 1} {completed ? 'complete' : 'challenge'}
      </p>
      <h2>{challenge.name}</h2>
      <dl>
        {challenge.parts.map(([amount, what]) => (
          <div key={what}>
            <dt>{amount}</dt>
            <dd>{what}</dd>
          </div>
        ))}
      </dl>
      <button className="cta" onClick={open}>
        {completed && <Check />}
        {completed ? 'View result' : 'View challenge'}
      </button>
    </section>
  )
}

const stars = Array.from({ length: 34 }, (_, i) => (
  <circle key={i} cx={(i * 97) % 390} cy={(i * i * 13 + i * 31) % 190} r={0.6 + (i % 3) * 0.35} />
))

function Scene({ count, children }) {
  return (
    <section className="scene" style={{ '--n': count }}>
      <div className="dawn" />
      <svg className="stars" viewBox="0 0 390 200" preserveAspectRatio="xMidYMin slice" aria-hidden="true">
        {stars}
      </svg>
      <div className="sun" />
      <svg className="hills" viewBox="0 0 390 150" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 62 38 44 66 58 112 20 146 46 176 34 226 70 268 40 304 60 344 30 390 56V150H0Z" />
        <path d="M0 96 52 74 98 98 150 70 208 104 262 82 318 108 390 78V150H0Z" />
        <path d="M0 124Q90 100 190 126T390 116V151H0Z" />
      </svg>
      {children}
    </section>
  )
}

// Open priorities stay until they're finished. A finished one stays crossed out for the rest of that day.
function Priorities({ items, today, change, finish }) {
  const rows = items.map((item, i) => ({ ...item, i })).filter((p) => !p.done || p.done === today)
  // The empty row at the end becomes a new priority as soon as something is typed in it.
  if (rows.filter((p) => !p.done).length < 3 && rows.every((p) => p.text))
    rows.push({ text: '', done: '', i: items.length })
  const remove = (i) => change(items.filter((_, n) => n !== i))
  function write(i, value) {
    const text = value.replace(/\n/g, ' ')
    change(i === items.length ? [...items, { text, done: '' }] : items.map((p, n) => (n === i ? { ...p, text } : p)))
  }
  // Keeps the cursor in the field, so an emptied row isn't removed while its button is being tapped.
  const hold = (e) => e.preventDefault()
  return (
    <div className="priorities">
      {rows.map(({ text, done, i }) => (
        <div className={`priority ${done ? 'finished' : ''}`} key={i}>
          <button
            className="box"
            role="checkbox"
            aria-checked={!!done}
            aria-label={`Finish ${text || 'priority'}`}
            disabled={!text.trim()}
            onMouseDown={hold}
            onClick={() => finish(i)}
          >
            <i>{done && <Check />}</i>
          </button>
          <Write
            value={text}
            change={(value) => write(i, value)}
            placeholder="Add a priority"
            aria-label={text ? 'Priority' : 'Add a priority'}
            enterKeyHint="done"
            onKeyDown={(e) => e.key === 'Enter' && e.target.blur()}
            onBlur={() => i < items.length && !text.trim() && remove(i)}
          />
          {text && (
            <button className="remove" aria-label={`Remove ${text}`} onMouseDown={hold} onClick={() => remove(i)}>
              <X />
            </button>
          )}
        </div>
      ))}
    </div>
  )
}

function HabitList({
  day,
  plan,
  patch,
  open,
  read,
  chapter,
  priorities,
  finished,
  excuses,
  choose,
  upNext,
  hasQueue,
  useNext,
  pickWorkout,
  future,
}) {
  const row = (id, content) => {
    if (plan['hide-' + id]) return null
    const { name } = habits.find((h) => h.id === id)
    return (
      <div className="habit">
        <button
          className="toggle"
          role="checkbox"
          aria-checked={!!day[id]}
          aria-label={name}
          disabled={future}
          onClick={() => patch({ [id]: !day[id] })}
        >
          <i>{day[id] && <Check />}</i>
        </button>
        {content(name)}
      </div>
    )
  }
  const link = (info, onClick, arrow = true) => (name) => (
    <button className="what" onClick={onClick}>
      <span>
        <strong>{name}</strong>
        <small>{info}</small>
      </span>
      {arrow && <ChevronRight />}
    </button>
  )
  function reflect(reflection) {
    const written = !!reflection.trim()
    patch(written === !!day.reflection?.trim() ? { reflection } : { reflection, thanks: written })
  }
  return (
    <section aria-label="Daily habits">
      {row('wake', link(day.time ? `Up at ${clock(day.time)}` : `Target ${clock(plan.alarm)}`, () => open('wake')))}
      {row('move', (name) => (
        <div className="what">
          <div className="between exercise-head">
            <strong>{name}</strong>
            <label className="minutes">
              <input
                type="number"
                inputMode="numeric"
                min="0"
                aria-label="Workout minutes"
                placeholder={plan.workout || '20'}
                value={day.minutes || ''}
                onChange={(e) => Number(e.target.value) >= 0 && patch({ minutes: e.target.value })}
              />
              min
            </label>
          </div>
          <Write
            value={day.activity}
            change={(activity) => patch(activity.trim() ? { activity } : { activity, queued: '' })}
            placeholder="Write your workout"
            aria-label="Workout"
          />
          {hasQueue && !day.move && (
            day.activity?.trim() ? (
              <button className="text-button swap" onClick={pickWorkout}>
                Swap workout
              </button>
            ) : (
              <div className="quick">
                {upNext && (
                  <button className="subtle" onClick={useNext}>
                    Use {upNext.name}
                  </button>
                )}
                <button className="subtle" onClick={pickWorkout}>
                  {upNext ? 'Other' : 'Pick workout'}
                </button>
              </div>
            )
          )}
        </div>
      ))}
      {row('tasks', (name) => (
        <div className="what">
          <strong>{name}</strong>
          <small>
            {priorities
              ? day.tasks
                ? 'Worked on today'
                : 'Work on at least one today'
              : finished || (future ? 'Unfinished ones carry over' : 'None finished')}
          </small>
          {priorities}
        </div>
      ))}
      {row('food', (name) => (
        <>
          {link(`${day.water || 0} of ${plan.waterGoal || 64} oz water`, () => open('food'), false)(name)}
          <button
            className="side subtle"
            aria-label="Add 8 oz of water"
            disabled={future}
            onClick={() => patch({ water: String(Number(day.water || 0) + 8) })}
          >
            + 8 oz
          </button>
        </>
      ))}
      {row('learn', link(chapter, read))}
      {row('thanks', (name) => (
        <label className="what">
          <strong>{name}</strong>
          <Write value={day.reflection} change={reflect} placeholder="Today I’m grateful for…" disabled={future} />
        </label>
      ))}
      <div className="between links">
        {!future && missed(day, plan).length > 0 && (
          <button className="text-button" onClick={excuses}>
            Talking yourself out of it?
          </button>
        )}
        <button className="text-button" onClick={choose}>
          Choose habits
        </button>
      </div>
    </section>
  )
}

function load() {
  try {
    const saved = localStorage.getItem(storageKey)
    return { data: saved ? parseBackup(saved) : fresh(), missing: !saved }
  } catch {
    return { data: fresh(), failed: true }
  }
}

function App() {
  const [initial] = useState(load)
  const [data, setData] = useState(initial.data)
  const [error, setError] = useState(initial.failed)
  const [today, setToday] = useState(localDate)
  const [selected, select] = useState(null)
  const [tab, setTab] = useState('Today')
  const [sheet, show] = useState(null)
  // Recordings finish saving later, so notes build on the newest data and not on what was rendered.
  const latest = useRef(data)
  latest.current = data
  const { plan, days, weeks, bible, priorities, notes, workouts } = data
  const upNext = nextWorkout(workouts)
  const current = plan.start ? (Date.parse(today) - Date.parse(plan.start)) / 86400000 : -1
  const index = selected ?? Math.min(30, Math.max(0, current))
  const week = Math.floor(index / 7)
  const day = days[index]
  const future = index > current
  // Habits missed yesterday that still aren't done today.
  const yesterday = index === current && days[current - 1]
  const again = yesterday ? missed(yesterday, plan).filter((h) => !day[h.id]) : []

  useEffect(() => {
    const tick = () => setToday(localDate())
    const timer = setInterval(tick, 30000)
    document.addEventListener('visibilitychange', tick)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [])

  useEffect(() => {
    if (initial.missing) save(initial.data)
    function sync(e) {
      if (e.key !== storageKey) return
      const latest = load()
      if (!latest.failed) setData(latest.data)
      setError(latest.failed)
    }
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [initial])

  function save(next, restore = false) {
    latest.current = next
    setData(next)
    if (initial.failed && error && !restore) return
    try {
      localStorage.setItem(storageKey, JSON.stringify(next))
      setError(false)
    } catch {
      setError(true)
    }
  }

  function update(section, i, fields) {
    save({ ...data, [section]: data[section].map((item, n) => (n === i ? { ...item, ...fields } : item)) })
  }
  function patchDay(fields) {
    let nextWorkouts = workouts
    let extra = 'tasks' in fields ? { auto: false } : {}
    if ('move' in fields) {
      const rot = rotatingWorkouts(workouts)
      const currentNext = rot.length ? workouts.next % rot.length : 0
      if (fields.move && rot.length && !day.advanced && day.queued === String(currentNext)) {
        nextWorkouts = { ...workouts, next: (currentNext + 1) % rot.length }
        extra = { ...extra, advanced: true }
      } else if (!fields.move && day.advanced && rot.length) {
        const prev = Number(day.queued)
        if (Number.isInteger(prev) && prev >= 0 && prev < rot.length) {
          nextWorkouts = { ...workouts, next: prev }
        }
        extra = { ...extra, advanced: false }
      }
    }
    save({
      ...data,
      workouts: nextWorkouts,
      days: days.map((item, n) => (n === index ? { ...item, ...fields, ...extra } : item)),
    })
  }
  function useWorkout(workout, rotIndex = -1) {
    const text = formatWorkout(workout)
    const currentText = day.activity?.trim()
    const isTemplate = workouts.list.some((item) => formatWorkout(item) === currentText)
    if (currentText && !isTemplate && currentText !== text) {
      if (!confirm(`Replace this workout with ${workout.name || 'this workout'}?`)) return
    }
    update('days', index, {
      activity: text,
      queued: workout.rotate && rotIndex >= 0 ? String(rotIndex) : '',
      advanced: false,
    })
    show(null)
  }
  // Finishing a priority checks off the habit for today. `auto` marks that, so undoing it only takes back its own check.
  function finishPriority(i) {
    const done = priorities[i].done ? '' : today
    const next = priorities.map((p, n) => (n === i ? { ...p, done } : p))
    const log = days[current]
    let fields = {}
    if (done && !log?.tasks) fields = { tasks: true, auto: true }
    else if (log?.auto && !next.some((p) => p.done === today)) fields = { tasks: false, auto: false }
    save({
      ...data,
      priorities: next,
      days: days.map((d, n) => (n === current ? { ...d, ...fields } : d)),
    })
  }
  const patchWeek = (i, fields) => update('weeks', i, fields)
  function navigate(tab, day = null) {
    select(day)
    setTab(tab)
    show(null)
    window.scrollTo(0, 0)
  }
  function changePlan(fields) {
    if (fields.start) select(null)
    save({ ...data, plan: { ...plan, ...fields } })
  }
  // A day's `chapter` is the one that checked off Learn & grow, so only undoing that chapter unchecks it.
  function changeReading(next) {
    const { title } = locate(Math.min(next.read, bible.read))
    const log = days[current]
    let fields = {}
    if (next.read > bible.read) {
      if (!log?.learn) fields = { learn: true, chapter: title }
    } else if (log?.chapter === title) fields = { learn: false, chapter: '' }
    save({ ...data, bible: next, days: days.map((d, i) => (i === current ? { ...d, ...fields } : d)) })
  }
  function changeNote(key, quote, edit) {
    const { notes } = latest.current
    const old = notes[key] || { text: '', saved: false, voices: [], quote }
    const note = { ...old, ...edit(old) }
    const next = { ...notes, [key]: note }
    if (!note.text.trim() && !note.saved && !note.voices.length) delete next[key]
    save({ ...latest.current, notes: next })
  }
  async function addVoice(key, quote, blob, seconds) {
    const id = String(Date.now())
    await putVoice(id, blob)
    changeNote(key, quote, (note) => ({ voices: [...note.voices, { id, seconds, date: localDate() }] }))
  }
  function removeVoice(key, quote, id) {
    changeNote(key, quote, (note) => ({ voices: note.voices.filter((voice) => voice.id !== id) }))
    deleteVoice(id).catch(() => {})
  }
  function start() {
    const today = localDate()
    // A chapter read earlier today counts toward Day 1.
    const first = bible.date === today ? { learn: true, chapter: locate(bible.read - 1).title } : {}
    save({
      ...data,
      plan: { ...plan, start: today },
      days: days.map((d, i) => (i === 0 ? { ...d, ...first } : d)),
    })
    navigate('Today')
  }
  function startOver() {
    if (!confirm('Start over? This clears your daily logs, challenges and weekly reviews. Your workout queue, priorities, goals, notes and Bible reading stay.'))
      return
    const { days, weeks } = fresh()
    save({ ...data, plan: { ...plan, start: '' }, days, weeks })
    navigate('Today')
  }
  const close = () => show(null)
  const total = shownHabits(plan).length
  const count = score(day, plan)
  const openHabit = habits.find((h) => h.id === sheet?.habit)
  const live = selected === null || index === current
  const finished = [
    ...priorities.filter((p) => plan.start && p.done === shift(plan.start, index)).map((p) => p.text),
    ...[1, 2, 3].filter((i) => day['done' + i] && day['task' + i]).map((i) => day['task' + i]),
  ]
  // After Day 31 the last day stays on screen, so its chapter isn't today's.
  const lastRead =
    live && bible.date === today ? locate(bible.read - 1).title : (!live || index === current) && day.chapter
  const chapter = lastRead
    ? `Read ${lastRead}`
    : !live
      ? 'Read, journal or practice a skill'
      : bible.read < chapterCount
        ? `Today’s chapter: ${locate(bible.read).title}`
        : 'You’ve read the whole Bible'
  const challengeCard = (i) => (
    <ChallengeCard key={i} week={i} completed={weeks[i].complete} open={() => show({ challenge: i })} />
  )
  return (
    <>
      <header>
        <div className="wrap between">
          <button className="brand" onClick={() => navigate('Today')}>
            <img src="./logo.svg" alt="" />
            Daybreak
          </button>
          <nav>
            {tabs.map(([name, Icon]) => (
              <button
                key={name}
                aria-current={tab === name ? 'page' : undefined}
                onClick={() => navigate(name)}
              >
                <Icon />
                {name}
              </button>
            ))}
          </nav>
          <button className="round" aria-label="Settings" onClick={() => show('settings')}>
            <Settings />
          </button>
        </div>
      </header>
      <main className="wrap">
        {error && <p role="alert">Device storage unavailable. Export a backup in Settings before closing.</p>}
        {tab === 'Today' ? (
          <>
            <Scene count={(count / total) * 6}>
              <p className="date">{plan.start ? format(shift(plan.start, index), true) : 'Not started yet'}</p>
              <h1>Day {index + 1}</h1>
              <p className="counter" aria-live="polite">
                {!plan.start ? 'Ready when you are' : count === total ? 'All done' : `${count} of ${total} done`}
              </p>
              <div className="pager" hidden={!plan.start}>
                <button aria-label="Previous day" disabled={!index} onClick={() => select(index - 1)}>
                  <ChevronLeft />
                </button>
                <button aria-label="Choose a day" onClick={() => show('calendar')}>
                  {index === current ? 'Today' : `Week ${week + 1}`}
                </button>
                <button aria-label="Next day" disabled={index === 30} onClick={() => select(index + 1)}>
                  <ChevronRight />
                </button>
              </div>
            </Scene>
            {!plan.start && (
              <div className="stack begin">
                <button className="primary" onClick={start}>
                  Start Day 1
                </button>
                <small>Today becomes Day 1, and the calendar and weekly challenges follow from there.</small>
              </div>
            )}
            {plan.start && (future || current > 30 || (selected !== null && index !== current)) && (
              <div className="notice between">
                <span>
                  {current < 0
                    ? `Your reset starts ${format(plan.start)}.`
                    : current > 30
                      ? 'Your 31-day reset has ended.'
                      : future
                        ? 'Plan ahead. Check in on the day.'
                        : 'Viewing a past day.'}
                </span>
                {current > 30 ? (
                  <button onClick={() => show('reflection')}>My reflection</button>
                ) : current < 0 ? (
                  <button onClick={() => navigate('My plan')}>My plan</button>
                ) : (
                  <button onClick={() => select(null)}>Back to today</button>
                )}
              </div>
            )}
            {again.length > 0 && (
              <button className="notice recover" onClick={() => show({ recover: current - 1 })}>
                <span>
                  <strong>Don’t miss two</strong>
                  Missed yesterday: {listHabits(again, plan)}.{yesterday.fix && ` Today’s change: ${yesterday.fix}`}
                </span>
                <ChevronRight />
              </button>
            )}
            <div className="columns">
              <HabitList
                day={day}
                plan={plan}
                patch={patchDay}
                open={(habit) => show({ habit })}
                read={() => navigate('Reading')}
                chapter={chapter}
                priorities={
                  live && (
                    <Priorities
                      items={priorities}
                      today={today}
                      change={(priorities) => save({ ...data, priorities })}
                      finish={finishPriority}
                    />
                  )
                }
                finished={finished.length > 0 && `Finished: ${finished.join(', ')}`}
                excuses={() => show('excuses')}
                choose={() => show('habits')}
                upNext={upNext}
                hasQueue={workouts.list.length > 0}
                useNext={() => upNext && useWorkout(upNext, upNext.index)}
                pickWorkout={() => show('workout')}
                future={future}
              />
              <aside>
                {week < 4 ? (
                  challengeCard(week)
                ) : (
                  <section className="card challenge">
                    <p className="kicker">Final stretch</p>
                    <h2>What will you keep?</h2>
                    <p>Finish your last three days and choose what you’ll carry into Day 32.</p>
                    <button className="cta" onClick={() => show('reflection')}>
                      My reflection
                    </button>
                  </section>
                )}
                <Debrief day={day} patch={patchDay} error={error} />
              </aside>
            </div>
          </>
        ) : tab === 'Reading' ? (
          <Reading
            bible={bible}
            today={today}
            change={changeReading}
            notes={notes}
            changeNote={changeNote}
            addVoice={addVoice}
            removeVoice={removeVoice}
          />
        ) : (
          <>
            <div className="page-heading">
              <h1>{tab}</h1>
              <p>
                {dayLabel(plan.start, 0)} to {dayLabel(plan.start, 30)}
              </p>
            </div>
            {tab === 'Challenges' && (
              <>
                <p>
                  One optional challenge per week. Scale it to your ability. Your daily score stays separate.
                </p>
                <div className="grid">{challenges.map((_, i) => challengeCard(i))}</div>
              </>
            )}
            {tab === 'Progress' && (
              <Progress
                data={data}
                current={current}
                week={week}
                patch={patchWeek}
                visit={(i) => navigate('Today', i)}
              />
            )}
            {tab === 'My plan' && (
              <Plan
                plan={plan}
                days={days}
                current={current}
                workouts={workouts}
                change={changePlan}
                write={(i, fields) => update('days', i, fields)}
                changeWorkouts={(next) => save({ ...data, workouts: next })}
              />
            )}
          </>
        )}
      </main>
      {sheet === 'settings' && (
        <Sheet title="Settings" close={close}>
          <Preferences
            data={data}
            restore={(next) => {
              save(next, true)
              navigate('Today')
            }}
            change={changePlan}
            startOver={startOver}
          />
        </Sheet>
      )}
      {sheet === 'calendar' && (
        <Sheet title="Choose a day" close={close}>
          <p>
            {format(plan.start)} – {format(shift(plan.start, 30))}
          </p>
          <div className="calendar">
            {days.map((d, i) => (
              <button key={i} className={i === index ? 'active' : ''} onClick={() => navigate('Today', i)}>
                {pad(i + 1)}
                <small>{format(shift(plan.start, i))}</small>
              </button>
            ))}
          </div>
          {current >= 0 && current < 31 && (
            <button className="text-button" onClick={() => navigate('Today')}>
              Go to today
            </button>
          )}
        </Sheet>
      )}
      {sheet === 'excuses' && (
        <Sheet title="Answer the excuse" close={close}>
          <Excuses plan={plan} change={changePlan} />
        </Sheet>
      )}
      {sheet === 'workout' && (
        <Sheet title="Pick a workout" close={close}>
          <WorkoutPicker
            workouts={workouts}
            pick={(w) => useWorkout(w, w.rotIndex)}
            edit={() => navigate('My plan')}
          />
        </Sheet>
      )}
      {sheet === 'habits' && (
        <Sheet title="Choose habits" close={close}>
          <ChooseHabits plan={plan} change={changePlan} />
        </Sheet>
      )}
      {sheet === 'reflection' && (
        <Sheet title="What will you keep?" close={close}>
          <Reflection plan={plan} change={changePlan} />
        </Sheet>
      )}
      {sheet?.recover != null && (
        <Sheet title="Don’t miss two" close={close}>
          <Recovery
            i={sheet.recover}
            day={days[sheet.recover]}
            plan={plan}
            patch={(fields) => update('days', sheet.recover, fields)}
            visit={() => navigate('Today', sheet.recover)}
            excuses={() => show('excuses')}
          />
        </Sheet>
      )}
      {openHabit && (
        <Sheet title={openHabit.name} close={close}>
          <HabitLog
            habit={openHabit}
            day={day}
            plan={plan}
            change={changePlan}
            patch={patchDay}
            future={future}
          />
        </Sheet>
      )}
      {sheet?.challenge != null && (
        <Sheet title={challenges[sheet.challenge].name} close={close}>
          <ChallengeLog
            i={sheet.challenge}
            start={plan.start}
            week={weeks[sheet.challenge]}
            patch={(fields) => patchWeek(sheet.challenge, fields)}
          />
        </Sheet>
      )}
    </>
  )
}

createRoot(document.getElementById('root')).render(<App />)
