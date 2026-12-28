import React, { useRef, useState } from 'react'
import { Check, Download, Upload } from 'lucide-react'
import {
  challenges,
  clock,
  dayLabel,
  habits,
  listHabits,
  localDate,
  missed,
  pad,
  parseBackup,
  score,
  shift,
  shownHabits,
} from './reset'
import { packVoices, unpackVoices } from './voice'

function fieldFor(record, patch) {
  return (key, label, type = 'text', placeholder = '') => {
    const props = {
      value: record[key] || '',
      placeholder,
      onChange(e) {
        const value = e.target.value
        if (['start', 'alarm'].includes(key) && !value) return
        if (key === 'start' && (value < '1900-01-01' || value > '9998-12-31')) return
        if (type === 'number' && Number(value) < 0) return
        patch({ [key]: value })
      },
    }
    return (
      <label>
        {label}
        {type === 'note' ? <textarea {...props} rows="3" /> : <input type={type} {...props} />}
      </label>
    )
  }
}

// A text field that sits in the page and grows with what's written.
export function Write({ value = '', change, ...props }) {
  return (
    <span className="write" data-value={value}>
      <textarea rows="1" value={value} onChange={(e) => change(e.target.value)} {...props} />
    </span>
  )
}

function MealGuide() {
  return (
    <details>
      <summary>Simple meal guide</summary>
      <p>
        Start with protein and vegetables. For a rough plate guide, try 1–2 palms of protein, 2 fists of
        vegetables, a cupped hand of carbs and a thumb of fat. Adjust to your needs.
      </p>
      <p>
        Keep it affordable: eggs, beans, chicken, frozen vegetables, rice, oats, fruit and plain yogurt. Swap
        sugary drinks or alcohol for water or unsweetened tea.
      </p>
      <p>
        On Sunday, cook two proteins and prep vegetables. Each night, pack lunch and pick breakfast. Eating
        out? Look for protein and a vegetable side. If a meal goes off plan, start again at the next one.
      </p>
    </details>
  )
}

function ReasonOrExcuse() {
  return (
    <div className="hint">
      <strong>Sick, hurt or run down?</strong> That’s a reason. Adjust the plan: walk or stretch, and see a
      doctor if you need one.
      <br />
      <strong>Busy, tired or not feeling it?</strong> That’s an excuse. Do it anyway.
    </div>
  )
}

export function Recovery({ i, day, plan, patch, visit, excuses }) {
  const field = fieldFor(day, patch)
  const misses = missed(day, plan)
  return (
    <>
      <p>
        {misses.length ? `You missed ${listHabits(misses, plan)} on Day ${i + 1}. ` : ''}One miss doesn’t erase the
        work. Leave the box empty, change one thing and get back to it today.
      </p>
      {field('cause', 'What got in the way?', 'note', 'The plan, the schedule or an excuse?')}
      {field('fix', 'What one thing will I change?', 'note', 'Lay out my gear the night before')}
      <ReasonOrExcuse />
      <div className="actions">
        <button className="subtle" onClick={excuses}>
          Excuses
        </button>
        <button className="subtle" onClick={visit}>
          Fix Day {i + 1} log
        </button>
      </div>
    </>
  )
}

const excuses = [
  ['I don’t have time.', 'A short workout still counts. Do twenty minutes and get on with your day.'],
  ['I’m too tired today.', 'Tired is a feeling. Go lighter, but go.'],
  ['I’ll start again tomorrow.', 'One bad choice doesn’t ruin the day. Make the next one a good one.'],
]

export function Excuses({ plan, change }) {
  const field = fieldFor(plan, change)
  return (
    <>
      <p>An excuse can sound like a good point. Spot it, answer it, then change how you do it, not whether.</p>
      <dl className="excuses">
        {excuses.map(([excuse, answer]) => (
          <div key={excuse}>
            <dt>“{excuse}”</dt>
            <dd>{answer}</dd>
          </div>
        ))}
      </dl>
      <ReasonOrExcuse />
      {field('excuse', 'The excuse I use most', 'note', 'Write it before it shows up')}
      {field('response', 'My answer to it', 'note')}
    </>
  )
}

export function HabitLog({ habit, plan, change, day, patch, future }) {
  const field = fieldFor(day, patch)
  const goal = fieldFor(plan, change)
  const { id } = habit
  return (
    <>
      <p>{habit.goal}</p>
      {id === 'wake' && (
        <>
          {field('time', 'I got up at', 'time')}
          {!future && (
            <button
              className="text-button"
              onClick={() => patch({ time: new Date().toTimeString().slice(0, 5) })}
            >
              Use current time
            </button>
          )}
          {goal('alarm', 'My target', 'time')}
          <small>Set the alarm on your phone. Daybreak tracks it but won’t ring.</small>
        </>
      )}
      {id === 'food' && (
        <>
          {field('water', 'Water today (oz)', 'number')}
          {goal('waterGoal', 'My daily goal (oz)', 'number', '64')}
          {field('foodNotes', 'Meal notes', 'note', 'What did you eat? What’s ready for tomorrow?')}
          <MealGuide />
        </>
      )}
      {!future && (
        <label className="mark">
          <input type="checkbox" checked={!!day[id]} onChange={(e) => patch({ [id]: e.target.checked })} />
          Habit complete
        </label>
      )}
    </>
  )
}

export function Debrief({ day, patch, error }) {
  return (
    <section className="debrief">
      <label>
        Tomorrow I’ll fix
        <textarea
          rows="3"
          placeholder="One thing to do better"
          value={day.note || ''}
          onChange={(e) => patch({ note: e.target.value })}
        />
      </label>
      <div className="autosave">
        {error ? (
          'Not saved. Export a backup in Settings.'
        ) : (
          <>
            <Check /> Saves automatically
          </>
        )}
      </div>
    </section>
  )
}

export function ChallengeLog({ i, start, week, patch }) {
  const field = fieldFor(week, patch)
  const challenge = challenges[i]
  return (
    <>
      <div className="label">
        Week {i + 1} · {dayLabel(start, i * 7)} – {dayLabel(start, i * 7 + 6)}
      </div>
      <strong>{challenge.text}</strong>
      <p>{challenge.tip}</p>
      {field('date', 'Attempt date', 'date')}
      {field('metric', challenge.metric, i === 1 ? 'text' : 'number')}
      {field('notes', 'Challenge log', 'note', 'Movement, splits or adjustments…')}
      <label className="mark">
        <input
          type="checkbox"
          checked={!!week.complete}
          onChange={(e) =>
            patch({ complete: e.target.checked, date: week.date || (e.target.checked ? localDate() : '') })
          }
        />
        Challenge complete
      </label>
    </>
  )
}

const minutesOf = (time) => time.split(':').reduce((hours, minutes) => hours * 60 + Number(minutes), 0)

// Points are [day index, value, habit checked]. `scale` turns a value into a height from 0 to 1.
function Chart({ type, label, points, target, scale }) {
  return (
    <>
      <div className={`chart ${type}`} role="img" aria-label={label}>
        <hr style={{ '--y': scale(target) }} />
        {points.map(([i, value, checked]) => (
          <i key={i} className={checked ? 'earned' : ''} style={{ '--x': i, '--y': scale(value) }} />
        ))}
      </div>
      <div className="between axis" aria-hidden="true">
        <span>Day 1</span>
        <span>Day 31</span>
      </div>
    </>
  )
}

function Trends({ plan, days, current }) {
  // Workouts can be planned ahead, so only days that have arrived count.
  const logged = days.slice(0, Math.max(0, current + 1))
  const wakes = logged.flatMap((d, i) => (d.time ? [[i, minutesOf(d.time), d.wake]] : []))
  const workouts = logged.flatMap((d, i) => (Number(d.minutes) > 0 ? [[i, Number(d.minutes), d.move]] : []))
  const total = (points) => points.reduce((sum, [, value]) => sum + value, 0)

  const alarm = minutesOf(plan.alarm)
  const times = [alarm, ...wakes.map(([, value]) => value)]
  const early = Math.min(...times) - 15
  const late = Math.max(...times) + 15
  const average = Math.round(total(wakes) / wakes.length)
  const wakeText = `Average ${clock(`${pad(Math.floor(average / 60))}:${pad(average % 60)}`)} over ${wakes.length} ${wakes.length === 1 ? 'morning' : 'mornings'}.`

  const goal = Number(plan.workout) || 20
  const most = Math.max(goal, ...workouts.map(([, value]) => value)) * 1.1
  const sum = Math.round(total(workouts))
  const workoutText = `${sum.toLocaleString()} minutes over ${workouts.length} ${workouts.length === 1 ? 'workout' : 'workouts'}, ${Math.round(sum / workouts.length)} on average.`
  return (
    <>
      <section className="trend" hidden={plan['hide-wake']}>
        <h2>Wake-ups</h2>
        {wakes.length ? (
          <>
            <p>{wakeText}</p>
            <Chart
              type="dots"
              label={wakeText}
              points={wakes}
              target={alarm}
              scale={(value) => (late - value) / (late - early)}
            />
            <small>Higher is earlier. The dashed line is your {clock(plan.alarm)} target.</small>
          </>
        ) : (
          <p>No times yet. On Today, tap Wake up early and add when you got up.</p>
        )}
      </section>
      <section className="trend" hidden={plan['hide-move']}>
        <h2>Workouts</h2>
        {workouts.length ? (
          <>
            <p>{workoutText}</p>
            <Chart
              type="bars"
              label={workoutText}
              points={workouts}
              target={goal}
              scale={(value) => value / most}
            />
            <small>The dashed line is your {goal}-minute goal. Red means you checked the habit off.</small>
          </>
        ) : (
          <p>No minutes yet. On Today, add your minutes next to Exercise.</p>
        )}
      </section>
    </>
  )
}

export function Progress({ data, current, week, patch, visit }) {
  const [i, setWeek] = useState(week)
  const { plan, days, weeks } = data
  const scores = days.map((day) => score(day, plan))
  const all = shownHabits(plan).length
  const slice = scores.slice(i * 7, i * 7 + 7)
  const field = fieldFor(weeks[i], (values) => patch(i, values))
  const perfect = scores.filter((n) => n === all).length
  return (
    <div className="columns">
      <aside>
        <section>
          <p className="summary">
            <strong>{perfect}</strong> {perfect === 1 ? 'day' : 'days'} at {all} of {all}.{' '}
            <strong>{weeks.filter((w) => w.complete).length}</strong> of 4 challenges done.
          </p>
          <div className="suns">
            {scores.map((n, j) => (
              <button
                key={j}
                disabled={!plan.start}
                onClick={() => visit(j)}
                aria-label={`Day ${j + 1}, ${plan.start ? `${dayLabel(plan.start, j)}, ` : ''}${n} of ${all}`}
                className={`${j > current ? 'later' : ''} ${j === current ? 'today' : ''}`}
              >
                <svg viewBox="0 0 40 30" aria-hidden="true">
                  <clipPath id={`horizon-${j}`}>
                    <path d="M0 0H40V24H0Z" />
                  </clipPath>
                  {n > 0 && (
                    <circle
                      className={n === all ? 'full' : ''}
                      cx="20"
                      cy={36 - (n / all) * 22.2}
                      r="10"
                      clipPath={`url(#horizon-${j})`}
                    />
                  )}
                  <path d="M3 24.5H37" />
                </svg>
                <span>{j + 1}</span>
              </button>
            ))}
          </div>
          <small>{plan.start && 'Tap a day to see its log. '}A missed day doesn’t reset your progress.</small>
        </section>
        <section className="totals">
          <h2>Habit totals</h2>
          {shownHabits(plan).map(({ id, name }) => {
            const total = days.filter((d) => d[id]).length
            return (
              <div key={id} style={{ '--v': total / 31 }}>
                <span>{name}</span>
                <i />
                <b>
                  {total}
                  <small>/31</small>
                </b>
              </div>
            )
          })}
        </section>
        <Trends plan={plan} days={days} current={current} />
      </aside>
      <section className="card stack">
        <h2>Weekly review</h2>
        <select aria-label="Review week" value={i} onChange={(e) => setWeek(Number(e.target.value))}>
          {weeks.map((_, n) => (
            <option key={n} value={n}>
              Week {n + 1} · {dayLabel(plan.start, n * 7)} –{' '}
              {dayLabel(plan.start, Math.min(30, n * 7 + 6))}
            </option>
          ))}
        </select>
        <div className="hint">
          {slice.filter((n) => n === all).length} of {slice.length} days at {all}/{all}
          {i < 4 && ` · Challenge ${weeks[i].complete ? 'complete' : 'open'}`}
        </div>
        {days.slice(i * 7, i * 7 + 7).map(
          (d, n) =>
            (d.cause || d.fix) && (
              <div className="hint" key={n}>
                <strong>Day {i * 7 + n + 1}</strong>
                {d.cause && <div>Got in the way: {d.cause}</div>}
                {d.fix && <div>Changed: {d.fix}</div>}
              </div>
            ),
        )}
        {field('right', 'What went well?', 'note')}
        {field('wrong', 'What got in the way?', 'note')}
        {field('change', 'What will you change?', 'note')}
        <small>
          Missed a habit? Leave it unchecked. Find the obstacle, change one thing and try again at the next
          opportunity.
        </small>
      </section>
    </div>
  )
}

export function Plan({ plan, days, current, change, write }) {
  const [all, showAll] = useState(false)
  const field = fieldFor(plan, change)
  const first = Math.max(0, current)
  const ahead = days.map((day, i) => ({ day, i })).slice(first, all ? 31 : first + 7)
  function name(i) {
    if (!plan.start) return `Day ${i + 1}`
    if (i === current) return 'Today'
    if (i === current + 1) return 'Tomorrow'
    return new Date(shift(plan.start, i)).toLocaleDateString('en-US', { timeZone: 'UTC', weekday: 'long' })
  }
  return (
    <div className="columns">
      <section>
        <h2>Workouts</h2>
        <p>{ahead.length ? 'Write as much or as little as you like. Each one shows up on its day.' : 'Your 31 days are done.'}</p>
        <div className="ahead">
          {ahead.map(({ day, i }) => (
            <label key={i}>
              <span>
                {name(i)} {day.move && <Check aria-label="Done" />}
                {plan.start && <small>{dayLabel(plan.start, i)}</small>}
              </span>
              <Write value={day.activity} change={(activity) => write(i, { activity })} placeholder="Add a workout" />
            </label>
          ))}
        </div>
        {!all && first + 7 < 31 && (
          <button className="text-button" onClick={() => showAll(true)}>
            Show all days
          </button>
        )}
        <details>
          <summary>Need a no-equipment workout?</summary>
          <p>
            Try a 5-minute easy walk, 10 minutes at a brisk pace and 5 minutes easy. Or alternate comfortable
            rounds of chair squats, wall push-ups and marching in place. Rest as needed. If you’re sick or hurt,
            prioritize recovery.
          </p>
        </details>
      </section>
      <aside>
        <section className="card stack goals">
          <h2>Daily goals</h2>
          {field('alarm', 'Wake up by', 'time')}
          {field('workout', 'Exercise (min)', 'number', '20')}
          {field('waterGoal', 'Water (oz)', 'number', '64')}
        </section>
        <section className="debrief">{field('notes', 'Notes', 'note', 'Anything you want to remember')}</section>
      </aside>
    </div>
  )
}

export function ChooseHabits({ plan, change }) {
  const last = shownHabits(plan).length === 1
  return (
    <>
      <p>Today and your score only count the habits you turn on. Hidden ones keep their history.</p>
      {habits.map(({ id, name }) => {
        const on = !plan['hide-' + id]
        return (
          <label className="mark" key={id}>
            <input type="checkbox" checked={on} disabled={on && last} onChange={() => change({ ['hide-' + id]: on })} />
            {name}
          </label>
        )
      })}
    </>
  )
}

export function Reflection({ plan, change }) {
  const field = fieldFor(plan, change)
  return (
    <>
      {field('excuses', 'Which excuses can I leave behind?', 'note')}
      {field('proof', 'What did I prove to myself?', 'note')}
      {field('difference', 'Which habit made the biggest difference?', 'note')}
      {field('continue', 'On Day 32, what will I keep or improve?', 'note')}
    </>
  )
}

export function Preferences({ data, restore, change, startOver }) {
  const field = fieldFor(data.plan, change)
  const input = useRef(null)
  const [error, setError] = useState('')
  async function download() {
    setError('')
    let voices
    try {
      voices = await packVoices(data.notes)
    } catch {
      return setError('Couldn’t read your voice notes, so nothing was exported. Try again.')
    }
    const link = document.createElement('a')
    link.href = URL.createObjectURL(new Blob([JSON.stringify({ ...data, voices })], { type: 'application/json' }))
    link.download = `daybreak-${localDate()}.json`
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 30000)
  }
  async function read(e) {
    const file = e.target.files[0]
    if (!file) return
    e.target.value = ''
    setError('')
    let next
    let voices
    try {
      ;({ voices = {}, ...next } = parseBackup(await file.text()))
    } catch {
      return setError('Couldn’t read this backup. Choose a Daybreak JSON file.')
    }
    try {
      const from = next.plan.start ? `with Day 1 on ${dayLabel(next.plan.start, 0)}` : 'that hasn’t started yet'
      if (!confirm(`Replace everything here with your backup ${from}?`)) return
      const clean = await unpackVoices(voices, next.notes)
      restore(next)
      clean().catch(() => {})
    } catch {
      setError('Couldn’t save the voice notes in this backup, so nothing was replaced.')
    }
  }
  return (
    <>
      {data.plan.start && (
        <>
          {field('start', 'Day 1 date', 'date')}
          <small>Changing the date moves all 31 days together. Your logs stay with their day numbers.</small>
          <button className="text-button" onClick={startOver}>
            Start over
          </button>
        </>
      )}
      <h3>Install on your phone</h3>
      <p>
        On iPhone, open in Safari, tap Share, then Add to Home Screen. Turn on Open as Web App if prompted. On
        Android, open in Chrome and choose Install app or Add to Home screen from the menu.
      </p>
      <h3>Your data</h3>
      <p>
        Logs stay in this browser or installed app. They don’t sync. A backup includes your
        Bible notes and recordings. Install before you start, and export one before switching devices, clearing storage or moving to another address.
      </p>
      <div className="actions">
        <button className="subtle" onClick={download}>
          <Download /> Export
        </button>
        <button className="subtle" onClick={() => input.current.click()}>
          <Upload /> Restore
        </button>
      </div>
      <input hidden type="file" accept=".json,application/json" ref={input} onChange={read} />
      {error && <p role="alert">{error}</p>}
    </>
  )
}
