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
  fresh,
  habits,
  listHabits,
  localDate,
  missed,
  pad,
  parseBackup,
  score,
  shift,
  storageKey,
} from './reset'
import { ChallengeLog, Debrief, Excuses, HabitLog, Plan, Preferences, Progress, Recovery } from './journal'
import { Reading } from './reading'
import { locate } from './bible'

const tabs = [
  ['Today', Sun],
  ['Reading', BookOpen],
  ['Challenges', Flag],
  ['Progress', ChartNoAxesColumn],
  ['My plan', NotebookPen],
]

function Sheet({ title, close, children }) {
  const ref = useRef(null)
  useEffect(() => {
    const dialog = ref.current
    dialog.showModal()
    dialog.focus()
    return () => dialog.close()
  }, [])
  return (
    <dialog
      ref={ref}
      tabIndex={-1}
      onCancel={close}
      aria-labelledby="sheet-title"
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <div className="sheet">
        <div className="between">
          <h2 id="sheet-title">{title}</h2>
          <button className="round" aria-label="Close" onClick={close}>
            <X />
          </button>
        </div>
        {children}
        <button className="primary" onClick={close}>
          Done
        </button>
      </div>
    </dialog>
  )
}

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

function HabitList({ day, plan, patch, open, excuses, future }) {
  const tasks = [1, 2, 3].filter((i) => day['done' + i]).length
  const workout = [day.activity, day.minutes && `${day.minutes} min`].filter(Boolean).join(', ')
  const info = [
    day.time ? `Up at ${clock(day.time)}` : `Target ${clock(plan.alarm)}, no snooze`,
    workout || `${plan.workout || 20} minutes of movement`,
    day.tasks ? 'All three finished' : tasks ? `${tasks} of 3 complete` : 'Pick your top three',
    day.food ? 'Meals and water on plan' : `${day.water || 0} of ${plan.waterGoal || 64} oz water`,
    day.studyTime
      ? `${day.studyTime} min logged`
      : day.chapter
        ? `Read ${day.chapter}`
        : `${plan.reading || 10} min, read or journal`,
    day.reflection || 'Name one good thing',
  ]
  return (
    <section aria-label="Daily habits">
      {habits.map(({ name, id }, i) => (
        <div className="habit" key={id}>
          <button
            className="toggle"
            role="checkbox"
            aria-checked={!!day[id]}
            aria-label={name}
            disabled={future}
            onClick={() => patch({ [id]: !day[id] })}
          >
            <i>{day[id] && <Check />}</i>
            <span>
              <strong>{name}</strong>
              <small>{info[i]}</small>
            </span>
          </button>
          <button className="more" onClick={() => open(i)} aria-label={`Log ${name}`}>
            <ChevronRight />
          </button>
        </div>
      ))}
      {!future && score(day) < 6 && (
        <button className="text-button" onClick={excuses}>
          Talking yourself out of it?
        </button>
      )}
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
  const { plan, days, weeks, bible } = data
  const current = plan.start ? (Date.parse(today) - Date.parse(plan.start)) / 86400000 : -1
  const index = selected ?? Math.min(30, Math.max(0, current))
  const week = Math.floor(index / 7)
  const day = days[index]
  const future = index > current
  // Habits missed yesterday that still aren't done today.
  const yesterday = index === current && days[current - 1]
  const again = yesterday ? missed(yesterday).filter((h) => !day[h.id]) : []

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
    if ('tasks' in fields) {
      const done = fields.tasks
      fields = { ...fields, done1: done, done2: done, done3: done }
    } else if ('done1' in fields || 'done2' in fields || 'done3' in fields) {
      const next = { ...day, ...fields }
      fields.tasks = !!(next.done1 && next.done2 && next.done3)
    }
    update('days', index, fields)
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
    if (!confirm('Start over? This clears your habit logs, challenges and weekly reviews. Your plan and Bible reading stay.'))
      return
    const { days, weeks } = fresh()
    save({ ...data, plan: { ...plan, start: '' }, days, weeks })
    navigate('Today')
  }
  const close = () => show(null)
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
            <Scene count={score(day)}>
              <p className="date">{plan.start ? format(shift(plan.start, index), true) : 'Not started yet'}</p>
              <h1>Day {index + 1}</h1>
              <p className="counter" aria-live="polite">
                {!plan.start ? 'Ready when you are' : score(day) === 6 ? 'All six done' : `${score(day)} of 6 done`}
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
                {current < 0 || current > 30 ? (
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
                  Missed yesterday: {listHabits(again)}.{yesterday.fix && ` Today’s change: ${yesterday.fix}`}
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
                excuses={() => show('excuses')}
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
                    <button className="cta" onClick={() => navigate('My plan')}>
                      My reflection
                    </button>
                  </section>
                )}
                <Debrief day={day} patch={patchDay} error={error} />
              </aside>
            </div>
          </>
        ) : tab === 'Reading' ? (
          <Reading bible={bible} today={today} change={changeReading} />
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
                change={changePlan}
                start={start}
                startOver={startOver}
                excuses={() => show('excuses')}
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
            plan={() => navigate('My plan')}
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
      {sheet?.recover != null && (
        <Sheet title="Don’t miss two" close={close}>
          <Recovery
            i={sheet.recover}
            day={days[sheet.recover]}
            patch={(fields) => update('days', sheet.recover, fields)}
            visit={() => navigate('Today', sheet.recover)}
            excuses={() => show('excuses')}
          />
        </Sheet>
      )}
      {sheet?.habit != null && (
        <Sheet title={habits[sheet.habit].name} close={close}>
          <HabitLog habit={habits[sheet.habit]} day={day} plan={plan} patch={patchDay} future={future} />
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
