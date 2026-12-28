import { chapterCount } from './bible'

export const habits = [
  {
    id: 'wake',
    name: 'Wake up early',
    goal: 'Get up at your target time without hitting snooze.',
  },
  {
    id: 'move',
    name: 'Exercise',
  },
  {
    id: 'tasks',
    name: 'Priorities',
  },
  {
    id: 'food',
    name: 'Eat clean & hydrate',
    goal: 'Stick to your meal plan and hit your water goal.',
  },
  {
    id: 'learn',
    name: 'Learn & grow',
  },
  {
    id: 'thanks',
    name: 'Practice gratitude',
  },
]

export const challenges = [
  {
    name: 'The 04:34 Club',
    parts: [
      ['4:34', 'AM wake-up'],
      ['20', 'min training'],
    ],
    text: 'Wake up at 4:34 AM and train for at least 20 minutes.',
    tip: 'Pick one morning. Set your alarm across the room and lay out your gear tonight. Run, lift or walk. Choose a later start if you need more sleep.',
    metric: 'Training time (minutes)',
  },
  {
    name: 'The 4:34 Challenge',
    parts: [
      ['100', 'air squats'],
      ['100', 'sit-ups'],
      ['100', 'burpees'],
      ['1.34', 'mile run'],
    ],
    text: 'Do 100 air squats, 100 sit-ups, 100 burpees and a 1.34-mile run.',
    tip: 'Break the reps into sets or spread them over the week. Try step-back burpees and walk the distance if that suits you better.',
    metric: 'Total time (optional)',
  },
  {
    name: 'The 4.34 Ruck',
    parts: [
      ['4.34', 'miles on foot'],
      ['Pack', 'optional'],
    ],
    text: 'Walk or hike 4.34 miles, with or without a loaded pack.',
    tip: 'Choose a familiar route. Start light and carry only what feels comfortable. No pack? Walk it without weight.',
    metric: 'Pack weight (lb)',
  },
  {
    name: 'The Afterburner',
    parts: [
      ['4:34', 'after a workout'],
      ['1', 'movement'],
    ],
    text: 'Finish a workout with 4 minutes and 34 seconds of one movement.',
    tip: 'Pick a familiar movement and set a 4:34 timer. Count good reps, take breaks as needed and stop if your form slips.',
    metric: 'Quality reps',
  },
]

export function localDate() {
  const now = new Date()
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10)
}

// Date-only strings advance by calendar days, even when daylight saving changes.
export function shift(date, days) {
  return new Date(Date.parse(date) + days * 86400000).toISOString().slice(0, 10)
}

export function format(date, long = false) {
  return new Date(date).toLocaleDateString('en-US', {
    timeZone: 'UTC',
    weekday: long ? 'long' : undefined,
    month: long ? 'long' : 'short',
    day: 'numeric',
  })
}

// Before Day 1 begins there are no dates, so days go by number.
export const dayLabel = (start, i) => (start ? format(shift(start, i)) : `Day ${i + 1}`)

export function clock(time) {
  const [hour, minutes] = time.split(':')
  return `${hour % 12 || 12}:${minutes} ${hour >= 12 ? 'PM' : 'AM'}`
}

export const pad = (n) => String(n).padStart(2, '0')
// Hidden habits keep their history but don't count toward the day.
export const shownHabits = (plan) => habits.filter((h) => !plan['hide-' + h.id])
export const score = (day, plan) => shownHabits(plan).filter((h) => day[h.id]).length
export const missed = (day, plan) => shownHabits(plan).filter((h) => !day[h.id])
export function listHabits(items, plan) {
  const names = items.map((h) => h.name)
  if (names.length > 3) return `${names.length === shownHabits(plan).length ? 'all ' : ''}${names.length} habits`
  return names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0]
}
export const storageKey = 'daybreak.v1'

export function defaultWorkouts() {
  return {
    next: 0,
    list: [
      {
        name: 'Day A · Strength & Pull',
        rotate: true,
        text: [
          'Warm-up: McGill Big 3 (6×8s holds) + 5 min backward sled drag',
          'Heavy sled push: 4–6 turf lengths',
          'DB Bulgarian split squat: 3–4×8/leg',
          'Weighted pull-ups or TRX inverted rows: 4×6–10',
          'Incline DB press: 3–4×8–10',
          'Heavy suitcase carry: 3×40 yd/side',
        ].join('\n'),
      },
      {
        name: 'Day B · Hard Engine',
        rotate: true,
        text: [
          'Warm-up: McGill Big 3 + 5 min easy bike or sled drag',
          '4–6 rounds (25–30 min, stay braced):',
          '• 90s hard assault bike or steep incline walk',
          '• Heavy turf sled push + backward drag',
          '• 12 goblet squats or walking lunges',
          '• 30s tall battle ropes (or 4–5 crisp TireFlip 180 reps)',
        ].join('\n'),
      },
      {
        name: 'Day C · Posterior & Tire',
        rotate: true,
        text: [
          'Warm-up: McGill Big 3 + 5 min backward sled drag',
          'TireFlip 180 (base weight, chest on tread, arms straight): 4×4–5 crisp reps, 90s rest',
          'Hip thrust (barbell or machine): 4×8–10',
          'Single-leg RDL: 3×8/leg',
          'Chest-supported row: 4×8–10',
          'Half-kneeling landmine press: 3×8–10/arm',
          'Light ATG split squat 2–3×8/leg + cable Pallof press 3×10/side',
        ].join('\n'),
      },
      {
        name: 'Home 40 lb KB',
        rotate: false,
        text: [
          'Warm-up: McGill Big 3 (6×8s holds)',
          '4 rounds (30 min):',
          '• 10 goblet squats',
          '• 8/leg reverse lunges or split squats',
          '• 8/leg single-leg RDLs',
          '• 8/arm half-kneeling KB press',
          '• 10/arm supported single-arm KB row',
          '• 45s/side suitcase or bottoms-up KB carry',
        ].join('\n'),
      },
      {
        name: 'Zone 2 Base',
        rotate: false,
        text: [
          '35–60 min easy conversational pace (full sentences)',
          'Brisk walk with arm swing, steep incline treadmill walk, easy bike or pain-free jog',
        ].join('\n'),
      },
    ],
  }
}

export const rotatingWorkouts = (workouts) => workouts.list.filter((w) => w.rotate)

export function nextWorkout(workouts) {
  const list = rotatingWorkouts(workouts)
  if (!list.length) return null
  const index = workouts.next % list.length
  return { ...list[index], index }
}

export const formatWorkout = (w) => [w.name.trim(), w.text.trim()].filter(Boolean).join('\n')

export function fresh() {
  return {
    version: 1,
    plan: { start: '', alarm: '06:00', workout: '20', waterGoal: '64' },
    days: Array.from({ length: 31 }, () => ({})),
    weeks: Array.from({ length: 5 }, () => ({})),
    bible: { read: 0, date: '' },
    priorities: [],
    notes: {},
    workouts: defaultWorkouts(),
  }
}

const oldPlan = {
  promise: 'I can count on myself to',
  training: 'Training',
  backup: 'Backup workout',
  obstacle: 'Biggest obstacle',
  meals: 'Meals',
  book: 'Reading',
  ritual: 'Gratitude',
  placement: 'Alarm goes',
  priorities: 'Choosing priorities',
}

// The plan used to be a long form, and priorities and workout notes belonged to a single day.
// Written answers become one note, and the latest unfinished priorities become the lasting list.
function simplify(data) {
  const { reading, ...plan } = data.plan
  const notes = []
  for (const [key, label] of Object.entries(oldPlan)) {
    if (plan[key]) notes.push(`${label}: ${plan[key]}`)
    delete plan[key]
  }
  if (notes.length) plan.notes = notes.join('\n')
  const latest = data.days.findLast((d) => d.task1 || d.task2 || d.task3) || {}
  const priorities = [1, 2, 3]
    .filter((i) => latest['task' + i] && !latest['done' + i])
    .map((i) => ({ text: latest['task' + i], done: '' }))
  const days = data.days.map(({ trainingNotes, ...day }) =>
    trainingNotes ? { ...day, activity: [day.activity, trainingNotes].filter(Boolean).join('\n') } : day,
  )
  return { ...data, plan, days, priorities }
}

function validNote([key, note]) {
  const [at, verse] = key.split(':').map(Number)
  return (
    Number.isInteger(at) &&
    at >= 0 &&
    at < chapterCount &&
    Number.isInteger(verse) &&
    verse >= 0 &&
    typeof note?.text === 'string' &&
    typeof note.quote === 'string' &&
    Array.isArray(note.voices) &&
    note.voices.every((v) => typeof v?.id === 'string' && Number.isInteger(v.seconds) && !isNaN(Date.parse(v.date)))
  )
}

function validWorkouts(w) {
  return (
    w &&
    typeof w === 'object' &&
    !Array.isArray(w) &&
    Number.isInteger(w.next) &&
    w.next >= 0 &&
    Array.isArray(w.list) &&
    w.list.every(
      (item) =>
        item &&
        typeof item === 'object' &&
        !Array.isArray(item) &&
        typeof item.name === 'string' &&
        typeof item.text === 'string' &&
        typeof item.rotate === 'boolean',
    )
  )
}

export function parseBackup(text) {
  const data = JSON.parse(text)
  const record = (obj) =>
    obj &&
    typeof obj === 'object' &&
    !Array.isArray(obj) &&
    Object.values(obj).every((v) => typeof v === 'string' || typeof v === 'boolean')
  const records = (items, count) => Array.isArray(items) && items.length === count && items.every(record)
  if (
    data?.version !== 1 ||
    !record(data.plan) ||
    !records(data.days, 31) ||
    !records(data.weeks, 5) ||
    (data.plan.start !== '' &&
      (!/^\d{4}-\d\d-\d\d$/.test(data.plan.start) || shift(data.plan.start, 0) !== data.plan.start)) ||
    !/^([01]\d|2[0-3]):[0-5]\d$/.test(data.plan.alarm) ||
    data.days.some((d) => d.time && typeof d.time !== 'string') ||
    (data.bible &&
      (!Number.isInteger(data.bible.read) ||
        data.bible.read < 0 ||
        data.bible.read > chapterCount ||
        typeof data.bible.date !== 'string')) ||
    (data.priorities &&
      (!Array.isArray(data.priorities) ||
        !data.priorities.every((p) => record(p) && typeof p.text === 'string' && typeof p.done === 'string'))) ||
    (data.notes && !Object.entries(data.notes).every(validNote)) ||
    (data.workouts && !validWorkouts(data.workouts))
  ) {
    throw new Error('Invalid Daybreak backup')
  }
  data.notes ??= {}
  data.workouts ??= defaultWorkouts()
  if (data.priorities) return data
  if (data.bible) return simplify(data)
  // Older versions made install day Day 1. If nothing was logged, wait for Start Day 1 instead.
  const used = [...data.days, ...data.weeks].some((log) => Object.values(log).some(Boolean))
  return simplify({ ...data, plan: { ...data.plan, start: used ? data.plan.start : '' }, bible: fresh().bible })
}
