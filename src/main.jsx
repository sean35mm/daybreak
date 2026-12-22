import React, { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  ArrowRight,
  CalendarDays,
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
import '@fontsource-variable/dm-sans'
import './style.css'
import {
  challenges,
  clock,
  format,
  fresh,
  habits,
  localDate,
  pad,
  parseBackup,
  score,
  shift,
  storageKey,
} from './reset'
import { ChallengeLog, Debrief, HabitLog, Plan, Preferences, Progress } from './journal'

const tabs = [
  ['Today', Sun],
  ['Challenges', Flag],
  ['Progress', ChartNoAxesColumn],
  ['My plan', NotebookPen],
]

function Sheet({ title, close, children }) {
  const ref = useRef(null)
  useEffect(() => {
    const dialog = ref.current
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return (
    <dialog
      ref={ref}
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
        <button className="primary wide" onClick={close}>
          Done
        </button>
      </div>
    </dialog>
  )
}

function ChallengeCard({ week, completed, open }) {
  const challenge = challenges[week]
  return (
    <section className="challenge card">
      <div className="label">
        {completed ? <Check /> : <Flag />} Week {week + 1} {completed ? 'complete' : 'challenge'}
      </div>
      <img className="badge" src="./badge.svg" alt="" />
      <h2>{challenge.name}</h2>
      <p>{challenge.text}</p>
      <button className="light" onClick={open}>
        {completed ? 'View result' : 'View challenge'} <ArrowRight />
      </button>
    </section>
  )
}

function HabitList({ day, plan, patch, open, future }) {
  const count = score(day)
  const tasks = [1, 2, 3].filter((i) => day['done' + i]).length
  const info = [
    `${day.time ? `Up at ${clock(day.time)}` : `Target: ${clock(plan.alarm)}`} · No snooze`,
    day.activity || `${plan.workout || 20} minutes of movement`,
    day.tasks ? 'All priorities complete' : tasks ? `${tasks} of 3 complete` : 'List them and finish in order',
    `${day.water ? `${day.water} / ` : ''}${plan.waterGoal || 64} oz water · Meal plan`,
    `${plan.reading || 10} min · Read or journal`,
    day.reflection || 'Reflect on one good thing',
  ]
  return (
    <section className="card habits">
      <div className="between">
        <h2>Daily habits</h2>
        <div className="counter" aria-live="polite">
          {count} of 6 {count === 6 && <Check />}
        </div>
      </div>
      <div className="segments">
        {habits.map(({ id }, i) => (
          <i key={id} className={count > i ? 'filled' : ''} />
        ))}
      </div>
      {habits.map(({ name, icon: Icon, id }, i) => (
        <div className="habit" key={id}>
          <button className="open-habit" onClick={() => open(i)} aria-label={`Log ${name}`}>
            <span className={`tile ${id}`}>
              <Icon />
            </span>
            <span className="habit-text">
              <strong>{name}</strong>
              <small>{info[i]}</small>
            </span>
            <ChevronRight className="chev" />
          </button>
          <button
            className="toggle"
            role="checkbox"
            aria-checked={!!day[id]}
            aria-label={name}
            disabled={future}
            onClick={() => patch({ [id]: !day[id] })}
          >
            <span>{day[id] && <Check />}</span>
          </button>
        </div>
      ))}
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
  const { plan, days, weeks } = data
  const current = (Date.parse(today) - Date.parse(plan.start)) / 86400000
  const index = selected ?? Math.min(30, Math.max(0, current))
  const week = Math.floor(index / 7)
  const day = days[index]
  const date = shift(plan.start, index)
  const future = index > current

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
            <section className="hero">
              <div className="label">
                <CalendarDays />
                {format(date, true)}
              </div>
              <h1>
                Day {pad(index + 1)} <span>of 31</span>
              </h1>
              <div className="pager">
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
            </section>
            {(future || current > 30 || (selected !== null && index !== current)) && (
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
            <div className="columns">
              <HabitList
                day={day}
                plan={plan}
                patch={patchDay}
                open={(habit) => show({ habit })}
                future={future}
              />
              <aside>
                {week < 4 ? (
                  challengeCard(week)
                ) : (
                  <section className="card challenge">
                    <div className="label">
                      <Flag /> Final stretch
                    </div>
                    <h2>What will you keep?</h2>
                    <p>Finish your last three days and choose what you’ll carry into Day 32.</p>
                    <button className="light" onClick={() => navigate('My plan')}>
                      My reflection <ArrowRight />
                    </button>
                  </section>
                )}
                <Debrief day={day} patch={patchDay} error={error} />
              </aside>
            </div>
          </>
        ) : (
          <>
            <div className="page-heading">
              <div className="label">
                31-day reset &nbsp; / &nbsp; {format(plan.start)} – {format(shift(plan.start, 30))}
              </div>
              <h1>{tab}</h1>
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
            {tab === 'My plan' && <Plan plan={plan} change={changePlan} />}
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
