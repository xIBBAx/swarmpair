export type PracticeId = 'website' | 'report' | 'cleanup';

export interface PracticeTask {
  id: PracticeId;
  name: string;
  outputLabel: string;
  brief: string;
  plan: [string, string, string];
  edit: string;
  question: string;
  choices: [string, string];
  file: string;
}

export const PRACTICE_TASKS: Record<PracticeId, PracticeTask> = {
  website: {
    id: 'website',
    name: 'Plan & build a website',
    outputLabel: 'Sample bakery page',
    brief: 'Give my neighborhood bakery a one-page website.',
    plan: [
      'Pick a reading order for the menu and hours.',
      'Use only the details on the owner’s note.',
      'Lay out a page that works on a phone.',
    ],
    edit: 'Apply your chosen reading order to the bakery page.',
    question: 'What should visitors see first?',
    choices: ['The menu', 'Opening hours'],
    file: 'little-fold-bakery.html',
  },
  report: {
    id: 'report',
    name: 'Turn 40 messy notes into a report',
    outputLabel: 'Sample field report',
    brief:
      'Turn my open-studio field notes into a report the organizers can use.',
    plan: [
      'Group the 40 notes by theme.',
      'Count the notes and keep their source numbers.',
      'Write a short report in the order you choose.',
    ],
    edit: 'Set the lead finding and carry that order through the report.',
    question: 'What should lead the report?',
    choices: ['Most mentioned', 'Accessibility'],
    file: 'open-studio-report.md',
  },
  cleanup: {
    id: 'cleanup',
    name: 'Fix & format a 20-file project',
    outputLabel: 'Sample project files',
    brief: 'Make a folder of 20 workshop listings consistent.',
    plan: [
      'Read the 20 sample JSON files.',
      'Try the formatting rule on one listing.',
      'Apply the same rule throughout the folder.',
    ],
    edit: 'Apply this sample edit to the remaining 19 files.',
    question: 'How far should the edit go?',
    choices: ['Format only', 'Also rename room_label'],
    file: 'workshop-listings.zip',
  },
};

export const bakery = {
  name: 'Little Fold',
  kind: 'Neighborhood bakery',
  menu: [
    ['Country loaf', '£4.80'],
    ['Seeded rye', '£5.20'],
    ['Butter bun', '£2.40'],
  ],
  hours: [
    ['Tue–Fri', '8am–3pm'],
    ['Saturday', '9am–2pm'],
  ],
  ownerNote:
    'Use the confirmed hours. Sunday is undecided. Keep Sunday off the public page.',
} as const;

// These are authored practice notes. Each note belongs to one theme; both the
// finding counts and the source references in the report come from these rows.
const fieldNotes = [
  ['Wayfinding', 'Couldn’t spot the entrance from the courtyard.'],
  ['Scheduling', 'Wanted the next demonstration time on the door.'],
  ['Booking', 'Couldn’t tell which sessions needed a ticket.'],
  ['Accessibility', 'Asked for a seat while waiting.'],
  ['Wayfinding', 'Followed the orange arrow straight to the print room.'],
  ['Scheduling', 'Two interesting talks started at the same time.'],
  ['Wayfinding', 'The floor map called the gallery by its old name.'],
  ['Booking', 'The confirmation email didn’t say if a friend could come.'],
  ['Accessibility', 'Wanted step-free directions from the street.'],
  ['Scheduling', 'A five-minute changeover felt too short.'],
  ['Wayfinding', 'Found ceramics after asking at the café.'],
  ['Booking', 'The drop-in sign made the afternoon session easy to join.'],
  ['Wayfinding', 'Wanted room numbers on the printed map.'],
  ['Scheduling', 'The paper schedule was easier to check than a phone.'],
  ['Booking', 'Asked whether materials were included in the ticket.'],
  ['Wayfinding', 'Missed the staircase behind the welcome desk.'],
  ['Accessibility', 'Looked for a quieter place between workshops.'],
  ['Scheduling', 'Wanted a clear finish time before booking a train.'],
  ['Wayfinding', 'The big window lettering was easy to follow.'],
  ['Booking', 'Asked when the waiting list would hear back.'],
  ['Scheduling', 'A reminder before the demo would have helped.'],
  ['Wayfinding', 'Walked into storage looking for the clay studio.'],
  ['Scheduling', 'The afternoon break overlapped with a short tour.'],
  ['Booking', 'Wanted the price visible before opening the booking form.'],
  ['Accessibility', 'Found the small labels hard to read.'],
  ['Wayfinding', 'Liked the matching colors on signs and maps.'],
  ['Booking', 'Asked if children needed separate tickets.'],
  ['Scheduling', 'Wanted the timetable posted at the entrance.'],
  ['Wayfinding', 'The lift exit had no arrow toward the gallery.'],
  ['Scheduling', 'A late start meant missing the next session.'],
  ['Accessibility', 'Wanted to know which rooms had space for a wheelchair.'],
  ['Wayfinding', 'Needed a landmark for the turn into the courtyard.'],
  ['Booking', 'Couldn’t see how to cancel an unused place.'],
  ['Scheduling', 'Liked having the next two times on a chalkboard.'],
  ['Wayfinding', 'Wanted both floors on one map.'],
  ['Booking', 'Asked whether walk-ins could use empty seats.'],
  ['Accessibility', 'Asked for written instructions during the demo.'],
  ['Wayfinding', 'The arrow disappeared at the second landing.'],
  ['Scheduling', 'Wanted the lunch break marked on the timetable.'],
  ['Wayfinding', 'Asked where to return after the outdoor tour.'],
] as const;

export const researchNotes = fieldNotes.map(([theme, text], index) => ({
  id: index + 1,
  theme,
  text,
}));
const findings = {
  Wayfinding: {
    takeaway:
      'Visitors describe losing the route at entrances and between rooms.',
    nextStep:
      'Walk the route from the courtyard and check the signs at each turn.',
  },
  Scheduling: {
    takeaway:
      'Session times and short changeovers made it hard to plan a visit.',
    nextStep:
      'Post the next start and finish times at each demonstration room.',
  },
  Booking: {
    takeaway:
      'Visitors had questions about tickets, guests, prices, and cancellations.',
    nextStep:
      'Put the ticket rules and total price alongside each workshop listing.',
  },
  Accessibility: {
    takeaway:
      'Visitors asked about seating, step-free routes, quiet space, and written instructions.',
    nextStep:
      'Publish access details before the event and identify a seat near each queue.',
  },
};
export function reportSections(accessFirst: boolean) {
  const themes = [
    'Wayfinding',
    'Scheduling',
    'Booking',
    'Accessibility',
  ] as const;
  return themes
    .map((theme) => ({
      theme,
      ...findings[theme],
      notes: researchNotes.filter((note) => note.theme === theme),
    }))
    .sort(
      (a, b) =>
        (accessFirst
          ? Number(b.theme === 'Accessibility') -
            Number(a.theme === 'Accessibility')
          : 0) || b.notes.length - a.notes.length,
    );
}

const workshops = [
  ['Letterpress', 'Print room', '09:00'],
  ['Bookbinding', 'Library', '09:15'],
  ['Clay forms', 'Clay studio', '09:30'],
  ['Paper marbling', 'Wet studio', '09:45'],
  ['Cyanotype', 'Darkroom', '10:00'],
  ['Pencil studies', 'Gallery', '10:15'],
  ['Loom weaving', 'Textile room', '10:30'],
  ['Wood joints', 'Woodshop', '10:45'],
  ['Ink mixing', 'Print room', '11:00'],
  ['Collage', 'Library', '11:15'],
  ['Glazing', 'Clay studio', '11:30'],
  ['Natural dyes', 'Wet studio', '11:45'],
  ['Contact prints', 'Darkroom', '12:00'],
  ['Life drawing', 'Gallery', '12:15'],
  ['Hand stitching', 'Textile room', '12:30'],
  ['Spoon carving', 'Woodshop', '12:45'],
  ['Linocut', 'Print room', '13:00'],
  ['Zines', 'Library', '13:15'],
  ['Tile pressing', 'Clay studio', '13:30'],
  ['Watercolor', 'Wet studio', '13:45'],
] as const;

export const listings = workshops.map(([title, room, time]) => ({
  filename: title.toLowerCase().replaceAll(' ', '-') + '.json',
  source: JSON.stringify({ title, room_label: room, start: time }),
}));

export function formatListing(source: string, rename: boolean) {
  const listing: Record<string, string> = JSON.parse(source);
  const result = rename
    ? Object.fromEntries(
        Object.entries(listing).map(([field, value]) => [
          field === 'room_label' ? 'room' : field,
          value,
        ]),
      )
    : listing;
  return JSON.stringify(result, null, 2) + '\n';
}
