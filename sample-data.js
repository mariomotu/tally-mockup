// Made-up sample data for one lifter. Nothing here was measured by a real device.
// It adds up to the figures shown in mockup.html (checked in stats.test.mjs).

// The last day the data covers. "This week" and "this month" count from here.
export const today = '2026-12-27';

// target: reps per set to reach before adding weight.
export const exercises = {
  'Bench press': { muscle: 'Chest', target: 8 },
  'Incline dumbbell press': { muscle: 'Chest', target: 10 },
  'Barbell row': { muscle: 'Back', target: 10 },
  'Lat pulldown': { muscle: 'Back', target: 10 },
  'Overhead press': { muscle: 'Shoulders', target: 8 },
  'Lateral raise': { muscle: 'Shoulders', target: 12 },
  'Bicep curl': { muscle: 'Arms', target: 10 },
  'Triceps pushdown': { muscle: 'Arms', target: 12 },
  'Squat': { muscle: 'Legs', target: 8 }
};

// reps: one number per set. rest: average seconds between sets.
export const workouts = [
  { date: '2026-11-02', minutes: 29, exercises: [
    { name: 'Bench press', kg: 72.5, reps: [8, 7, 7], rest: 155 },
    { name: 'Overhead press', kg: 40, reps: [8, 7, 7], rest: 130 }
  ] },
  { date: '2026-11-04', minutes: 32, exercises: [
    { name: 'Barbell row', kg: 52.5, reps: [10, 9, 9], rest: 120 },
    { name: 'Lat pulldown', kg: 50, reps: [10, 10, 9], rest: 105 },
    { name: 'Bicep curl', kg: 25, reps: [10, 10, 9], rest: 75 }
  ] },
  { date: '2026-11-05', minutes: 36, exercises: [
    { name: 'Bench press', kg: 72.5, reps: [8, 8, 8], rest: 165 },
    { name: 'Incline dumbbell press', kg: 40, reps: [10, 9, 8], rest: 115 },
    { name: 'Triceps pushdown', kg: 25, reps: [12, 12, 10, 10], rest: 65 }
  ] },
  { date: '2026-11-07', minutes: 28, exercises: [
    { name: 'Barbell row', kg: 52.5, reps: [10, 10, 9], rest: 130 },
    { name: 'Squat', kg: 90, reps: [8, 7, 7], rest: 145 }
  ] },
  { date: '2026-11-09', minutes: 29, exercises: [
    { name: 'Bench press', kg: 75, reps: [6, 5, 5], rest: 155 },
    { name: 'Overhead press', kg: 40, reps: [8, 8, 7], rest: 140 }
  ] },
  { date: '2026-11-11', minutes: 33, exercises: [
    { name: 'Barbell row', kg: 52.5, reps: [10, 10, 10], rest: 120 },
    { name: 'Lat pulldown', kg: 52.5, reps: [10, 9, 9], rest: 115 },
    { name: 'Bicep curl', kg: 25, reps: [10, 10, 10], rest: 85 }
  ] },
  { date: '2026-11-12', minutes: 36, exercises: [
    { name: 'Bench press', kg: 75, reps: [6, 6, 5], rest: 165 },
    { name: 'Incline dumbbell press', kg: 40, reps: [10, 10, 9], rest: 125 },
    { name: 'Lateral raise', kg: 14, reps: [12, 12, 10, 10], rest: 55 }
  ] },
  { date: '2026-11-14', minutes: 29, exercises: [
    { name: 'Barbell row', kg: 55, reps: [9, 9, 8], rest: 130 },
    { name: 'Squat', kg: 90, reps: [8, 8, 7], rest: 155 }
  ] },
  { date: '2026-11-16', minutes: 29, exercises: [
    { name: 'Bench press', kg: 75, reps: [7, 6, 6], rest: 155 },
    { name: 'Overhead press', kg: 40, reps: [8, 8, 8], rest: 130 }
  ] },
  { date: '2026-11-18', minutes: 32, exercises: [
    { name: 'Barbell row', kg: 55, reps: [10, 9, 9], rest: 120 },
    { name: 'Lat pulldown', kg: 52.5, reps: [10, 10, 10], rest: 105 },
    { name: 'Bicep curl', kg: 27.5, reps: [9, 8, 8], rest: 75 }
  ] },
  { date: '2026-11-19', minutes: 37, exercises: [
    { name: 'Bench press', kg: 75, reps: [7, 7, 6], rest: 165 },
    { name: 'Incline dumbbell press', kg: 44, reps: [8, 8, 7], rest: 115 },
    { name: 'Triceps pushdown', kg: 25, reps: [12, 12, 12, 11], rest: 75 }
  ] },
  { date: '2026-11-23', minutes: 29, exercises: [
    { name: 'Bench press', kg: 75, reps: [8, 7, 7], rest: 155 },
    { name: 'Overhead press', kg: 42.5, reps: [7, 6, 6], rest: 140 }
  ] },
  { date: '2026-11-25', minutes: 43, exercises: [
    { name: 'Barbell row', kg: 55, reps: [10, 10, 10], rest: 130 },
    { name: 'Lat pulldown', kg: 55, reps: [10, 9, 8], rest: 115 },
    { name: 'Squat', kg: 92.5, reps: [8, 7, 7], rest: 145 },
    { name: 'Bicep curl', kg: 27.5, reps: [10, 9, 8], rest: 85 }
  ] },
  { date: '2026-11-26', minutes: 28, exercises: [
    { name: 'Bench press', kg: 75, reps: [8, 8, 7], rest: 165 },
    { name: 'Lateral raise', kg: 14, reps: [12, 12, 12, 10], rest: 65 }
  ] },
  { date: '2026-12-01', minutes: 29, exercises: [
    { name: 'Bench press', kg: 77.5, reps: [7, 6, 6], rest: 155 },
    { name: 'Overhead press', kg: 42.5, reps: [7, 7, 6], rest: 130 }
  ] },
  { date: '2026-12-03', minutes: 32, exercises: [
    { name: 'Barbell row', kg: 57.5, reps: [9, 8, 8], rest: 120 },
    { name: 'Lat pulldown', kg: 55, reps: [10, 10, 9], rest: 105 },
    { name: 'Bicep curl', kg: 27.5, reps: [10, 9, 9], rest: 75 }
  ] },
  { date: '2026-12-04', minutes: 36, exercises: [
    { name: 'Bench press', kg: 77.5, reps: [7, 7, 7], rest: 165 },
    { name: 'Incline dumbbell press', kg: 44, reps: [9, 8, 8], rest: 125 },
    { name: 'Triceps pushdown', kg: 27.5, reps: [12, 11, 10, 10], rest: 65 }
  ] },
  { date: '2026-12-07', minutes: 29, exercises: [
    { name: 'Bench press', kg: 77.5, reps: [8, 7, 7], rest: 155 },
    { name: 'Overhead press', kg: 42.5, reps: [8, 7, 7], rest: 140 }
  ] },
  { date: '2026-12-09', minutes: 29, exercises: [
    { name: 'Barbell row', kg: 57.5, reps: [10, 9, 9], rest: 130 },
    { name: 'Squat', kg: 95, reps: [7, 7, 6], rest: 155 }
  ] },
  { date: '2026-12-10', minutes: 36, exercises: [
    { name: 'Bench press', kg: 77.5, reps: [8, 8, 7], rest: 165 },
    { name: 'Incline dumbbell press', kg: 44, reps: [10, 9, 8], rest: 115 },
    { name: 'Lateral raise', kg: 16, reps: [12, 10, 10, 9], rest: 60 }
  ] },
  { date: '2026-12-12', minutes: 33, exercises: [
    { name: 'Barbell row', kg: 57.5, reps: [10, 10, 9], rest: 120 },
    { name: 'Lat pulldown', kg: 55, reps: [10, 10, 10], rest: 115 },
    { name: 'Bicep curl', kg: 27.5, reps: [10, 10, 9], rest: 85 }
  ] },
  { date: '2026-12-14', minutes: 29, exercises: [
    { name: 'Bench press', kg: 80, reps: [7, 6, 6], rest: 155 },
    { name: 'Overhead press', kg: 42.5, reps: [8, 8, 7], rest: 130 }
  ] },
  { date: '2026-12-16', minutes: 36, exercises: [
    { name: 'Barbell row', kg: 57.5, reps: [10, 10, 10], rest: 130 },
    { name: 'Lat pulldown', kg: 57.5, reps: [9, 9, 8], rest: 105 },
    { name: 'Squat', kg: 95, reps: [8, 7, 7], rest: 145 }
  ] },
  { date: '2026-12-17', minutes: 30, exercises: [
    { name: 'Bench press', kg: 80, reps: [7, 7, 7], rest: 165 },
    { name: 'Overhead press', kg: 42.5, reps: [8, 8, 8], rest: 140 }
  ] },
  { date: '2026-12-19', minutes: 32, exercises: [
    { name: 'Barbell row', kg: 60, reps: [9, 8, 8], rest: 120 },
    { name: 'Lat pulldown', kg: 57.5, reps: [10, 9, 9], rest: 115 },
    { name: 'Bicep curl', kg: 27.5, reps: [10, 10, 10], rest: 75 }
  ] },
  { date: '2026-12-21', minutes: 29, exercises: [
    { name: 'Bench press', kg: 80, reps: [8, 7, 7], rest: 155 },
    { name: 'Overhead press', kg: 45, reps: [6, 6, 5], rest: 130 }
  ] },
  { date: '2026-12-22', minutes: 35, exercises: [
    { name: 'Barbell row', kg: 60, reps: [10, 9, 8], rest: 130 },
    { name: 'Squat', kg: 97.5, reps: [7, 6, 6], rest: 155 },
    { name: 'Bicep curl', kg: 30, reps: [8, 8, 7], rest: 85 }
  ] },
  { date: '2026-12-23', minutes: 37, exercises: [
    { name: 'Bench press', kg: 80, reps: [8, 8, 8], rest: 165 },
    { name: 'Incline dumbbell press', kg: 44, reps: [10, 10, 9], rest: 125 },
    { name: 'Triceps pushdown', kg: 27.5, reps: [12, 12, 11, 10], rest: 75 }
  ] },
  { date: '2026-12-26', minutes: 30, exercises: [
    { name: 'Bench press', kg: 80, reps: [8, 8, 8], rest: 160 },
    { name: 'Overhead press', kg: 45, reps: [7, 6, 6], rest: 140 }
  ] }
];
