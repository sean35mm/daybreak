import React, { useRef, useState } from 'react'
import { ArrowRight, Check, Download, Upload } from 'lucide-react'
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
} from './reset'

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

export function Recovery({ i, day, patch, visit, excuses }) {
  const field = fieldFor(day, patch)
  const misses = missed(day)
  return (
    <>
      <p>
        {misses.length ? `You missed ${listHabits(misses)} on Day ${i + 1}. ` : ''}One miss doesn’t erase the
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
      {plan.backup && <div className="hint">Your backup workout: {plan.backup}</div>}
      <ReasonOrExcuse />
      {field('excuse', 'The excuse I use most', 'note', 'Write it before it shows up')}
      {field('response', 'My answer to it', 'note')}
    </>
  )
}

export function HabitLog({ habit, plan, day, patch, future }) {
  const field = fieldFor(day, patch)
  const { id } = habit
  return (
    <>
      <p>{habit.goal}</p>
      {id === 'wake' && (
        <>
          <div className="hint">
            Target: {clock(plan.alarm)} · {plan.placement || 'Set your phone alarm across the room.'}
          </div>
          {field('time', 'Actual wake-up', 'time')}
          {!future && (
            <button
              className="text-button"
              onClick={() => patch({ time: new Date().toTimeString().slice(0, 5) })}
            >
              Use current time
            </button>
          )}
        </>
      )}
      {id === 'move' && (
        <>
          <div className="hint">
            {plan.workout || 20} min · {plan.training || 'Choose a time and place in My plan.'}
            <br />
            Backup: {plan.backup || 'Walk or do gentle mobility work.'}
          </div>
          {field('activity', 'Workout', 'text', 'Walk, run, strength…')}
          {field('minutes', 'Minutes', 'number')}
          {field('trainingNotes', 'Training notes', 'note', 'Distance, sets, reps or how you felt…')}
          <details>
            <summary>Need a no-equipment workout?</summary>
            <p>
              Try a 5-minute easy walk, 10 minutes at a brisk pace and 5 minutes easy. Or alternate
              comfortable rounds of chair squats, wall push-ups and marching in place. Rest as needed. If
              you’re sick or hurt, prioritize recovery.
            </p>
          </details>
        </>
      )}
      {id === 'tasks' && (
        <>
          {plan.priorities && <div className="hint">Planning time: {plan.priorities}</div>}
          {[1, 2, 3].map((i) => (
            <div className="task" key={i}>
              <input
                type="checkbox"
                disabled={future}
                aria-label={`Finish priority ${i}`}
                checked={!!day['done' + i]}
                onChange={(e) => patch({ ['done' + i]: e.target.checked })}
              />
              {field('task' + i, `Priority ${i}`)}
            </div>
          ))}
        </>
      )}
      {id === 'food' && (
        <>
          {plan.meals && <div className="hint">{plan.meals}</div>}
          {field('water', `Water (oz) · Goal: ${plan.waterGoal || 64} oz`, 'number')}
          <div className="actions">
            {[8, 16, 24].map((n) => (
              <button
                key={n}
                className="subtle"
                onClick={() => patch({ water: String(Number(day.water || 0) + n) })}
              >
                + {n} oz
              </button>
            ))}
          </div>
          {field('foodNotes', 'Meal notes', 'note', 'What did you eat? What’s ready for tomorrow?')}
          <MealGuide />
        </>
      )}
      {id === 'learn' && (
        <>
          <div className="hint">
            {plan.reading || 10} min · {plan.book || 'Choose a book or skill you want to explore.'}
          </div>
          {field('studyTime', 'Minutes', 'number')}
          {field('lesson', 'What stuck with you?', 'note')}
        </>
      )}
      {id === 'thanks' && (
        <>
          {plan.ritual && <div className="hint">{plan.ritual}</div>}
          {field('reflection', 'Today I’m grateful for…', 'note')}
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
      <section className="trend">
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
          <p>No times yet. On Today, tap the arrow next to Wake up early and add when you got up.</p>
        )}
      </section>
      <section className="trend">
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
          <p>No minutes yet. On Today, tap the arrow next to Exercise and add your workout.</p>
        )}
      </section>
    </>
  )
}

export function Progress({ data, current, week, patch, visit }) {
  const [i, setWeek] = useState(week)
  const { plan, days, weeks } = data
  const scores = days.map(score)
  const slice = scores.slice(i * 7, i * 7 + 7)
  const field = fieldFor(weeks[i], (values) => patch(i, values))
  const perfect = scores.filter((n) => n === 6).length
  return (
    <div className="columns">
      <aside>
        <section>
          <p className="summary">
            <strong>{perfect}</strong> {perfect === 1 ? 'day' : 'days'} at 6 of 6.{' '}
            <strong>{weeks.filter((w) => w.complete).length}</strong> of 4 challenges done.
          </p>
          <div className="suns">
            {scores.map((n, j) => (
              <button
                key={j}
                disabled={!plan.start}
                onClick={() => visit(j)}
                aria-label={`Day ${j + 1}, ${plan.start ? `${dayLabel(plan.start, j)}, ` : ''}${n} of 6`}
                className={`${j > current ? 'later' : ''} ${j === current ? 'today' : ''}`}
              >
                <svg viewBox="0 0 40 30" aria-hidden="true">
                  <clipPath id={`horizon-${j}`}>
                    <path d="M0 0H40V24H0Z" />
                  </clipPath>
                  {n > 0 && (
                    <circle
                      className={n === 6 ? 'full' : ''}
                      cx="20"
                      cy={36 - n * 3.7}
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
          {habits.map(({ id, name }) => {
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
          {slice.filter((n) => n === 6).length} of {slice.length} days at 6/6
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

export function Plan({ plan, change, start, startOver, excuses }) {
  const field = fieldFor(plan, change)
  return (
    <>
      <p>Pick realistic targets. Changes save on this device as you go.</p>
      <div className="grid plan">
        <section className="card stack">
          <h2>My reset</h2>
          {plan.start ? (
            <>
              {field('start', 'Day 1 date', 'date')}
              <small>Changing the date moves all 31 days together. Your logs stay with their day numbers.</small>
              <button className="text-button" onClick={startOver}>
                Start over
              </button>
            </>
          ) : (
            <>
              <button className="primary" onClick={start}>
                Start Day 1
              </button>
              <small>Tap it the morning you begin. Fill in the rest of your plan first if you like.</small>
            </>
          )}
          {field('alarm', 'Wake-up target', 'time')}
          <small>Set the alarm on your phone. Daybreak tracks it but won’t ring.</small>
          {field('placement', 'Where will the alarm go?', 'text', 'Across the room')}
          {field('promise', 'What can I count on myself to do?', 'note')}
        </section>
        <section className="card stack">
          <h2>Training & priorities</h2>
          {field('workout', 'Daily movement (minutes)', 'number', '20')}
          {field('training', 'When and where will I train?', 'text', 'Before work, at home')}
          {field('backup', 'My backup workout', 'text', 'A brisk walk after lunch')}
          {field('priorities', 'When will I choose my top three?', 'text', 'The night before')}
          {field('obstacle', 'My biggest obstacle and how I’ll respond', 'note')}
          <button className="subtle" onClick={excuses}>
            Excuses and answers <ArrowRight />
          </button>
        </section>
        <section className="card stack">
          <h2>Nutrition & growth</h2>
          {field('waterGoal', 'Daily water target (oz)', 'number', '64')}
          {field(
            'meals',
            'My meal plan',
            'note',
            'What to add, what to cut, and a plan for my hardest meal…',
          )}
          <MealGuide />
          {field('reading', 'Daily learning (minutes)', 'number', '10')}
          {field('book', 'My first book or skill and when I’ll practice')}
          {field('ritual', 'How and when will I show gratitude?')}
        </section>
        <section className="card stack">
          <h2>Day 31 reflection</h2>
          {field('excuses', 'Which excuses can I leave behind?', 'note')}
          {field('proof', 'What did I prove to myself?', 'note')}
          {field('difference', 'Which habit made the biggest difference?', 'note')}
          {field('continue', 'On Day 32, what will I keep or improve?', 'note')}
        </section>
      </div>
    </>
  )
}

export function Preferences({ data, restore, plan }) {
  const input = useRef(null)
  const [error, setError] = useState('')
  function download() {
    const link = document.createElement('a')
    link.href = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: 'application/json' }))
    link.download = `daybreak-${localDate()}.json`
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 30000)
  }
  async function read(e) {
    const file = e.target.files[0]
    if (!file) return
    e.target.value = ''
    setError('')
    try {
      const next = parseBackup(await file.text())
      const from = next.plan.start ? `with Day 1 on ${dayLabel(next.plan.start, 0)}` : 'that hasn’t started yet'
      if (confirm(`Replace everything here with your backup ${from}?`))
        restore(next)
    } catch {
      setError('Couldn’t read this backup. Choose a Daybreak JSON file.')
    }
  }
  return (
    <>
      <button className="subtle" onClick={plan}>
        My plan & daily goals <ArrowRight />
      </button>
      <h3>Install on your phone</h3>
      <p>
        On iPhone, open in Safari, tap Share, then Add to Home Screen. Turn on Open as Web App if prompted. On
        Android, open in Chrome and choose Install app or Add to Home screen from the menu.
      </p>
      <h3>Your data</h3>
      <p>
        Logs stay in this browser or installed app. They don’t sync. Install before you start, and export a
        backup before switching devices, clearing storage or moving to another address.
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
