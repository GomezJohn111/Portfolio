// Everything you are likely to change lives here. Edit the words, save, and refresh.
//
// Entries marked  sample: true  are MADE UP, to show how the page looks when it is full.
// They carry a "Sample" tag on the page. Replace or delete them before this goes live.
//
// "screen" is what the flip-dot display shows for an entry: "wide" lines for computers,
// "narrow" lines for phones (capital letters, numbers and ! ? + . only).
window.CONTENT = {
  // Shown one at a time at the top.
  taglines: [
    'Taking things from “it works on my laptop” to live, reliable, and easy to grow.',
    'Build interfaces, flows, and the glue between them.',
    'From a blank file to a page people can open on any screen.',
    'Design it, build it, ship it, then keep making it better.',
  ],

  // The home page shows the first three. The projects page shows them all, in this order.
  // "art" can be fish, calendar or chart (drawn in js/board.js).
  projects: [
    {
      name: 'Moonjaw',
      line: 'A cozy fishing game on a tiny planet, free in your browser.',
      about: 'Seven islands to explore, solo or with friends. Built with three.js and Vite.',
      links: [['Play it', 'https://moonjaw.site/'], ['See the code', 'https://github.com/GomezJohn111/Moonjaw']],
      image: 'assets/work/moonjaw.jpg',
      screen: { wide: ['MOONJAW'], narrow: ['MOON', 'JAW'], art: 'fish' },
    },
    {
      sample: true,
      name: 'Clinic bookings',
      line: 'Patients pick a time, staff see the day at a glance.',
      about: 'A made-up client project: booking form, reminders and a calendar for the front desk.',
      links: [],
      screen: { wide: ['BOOKINGS'], narrow: ['BOOK', 'INGS'], art: 'calendar' },
    },
    {
      sample: true,
      name: 'Shop dashboard',
      line: 'Sales and stock for a small store on one screen.',
      about: 'A made-up side project: daily totals, low-stock warnings and a weekly chart.',
      links: [],
      screen: { wide: ['DASHBOARD'], narrow: ['DASH', 'BOARD'], art: 'chart' },
    },
    {
      sample: true,
      name: 'Cafe menu',
      line: 'A menu that the owner can update from a phone.',
      about: 'A made-up side project: dishes, prices and what is sold out today.',
      links: [],
      screen: { wide: ['CAFE MENU'], narrow: ['CAFE', 'MENU'], art: 'chart' },
    },
    {
      sample: true,
      name: 'Class portal',
      line: 'Schedules, grades and notices in one place.',
      about: 'A made-up client project: a sign-in for students and a page for teachers.',
      links: [],
      screen: { wide: ['CLASSES'], narrow: ['CLASS'], art: 'calendar' },
    },
    {
      sample: true,
      name: 'Event tickets',
      line: 'Sign up, get a code, show it at the door.',
      about: 'A made-up client project: registration, a guest list and check-in.',
      links: [],
      screen: { wide: ['TICKETS'], narrow: ['TICK', 'ETS'], art: 'chart' },
    },
  ],

  experience: [
    {
      sample: true,
      name: 'Front-end developer',
      line: 'Sample Studio, 2026 to now',
      about: 'Builds client websites from design file to launch, and looks after them afterwards.',
      screen: { wide: ['2026', 'TO NOW'], narrow: ['2026', 'TO', 'NOW'] },
    },
    {
      sample: true,
      name: 'Web development intern',
      line: 'Example Company, 2025',
      about: 'Fixed layout bugs, built small features and learned how a team reviews code.',
      screen: { wide: ['2025'], narrow: ['2025'] },
    },
  ],

  education: [
    { sample: true, name: 'BS Information Technology', line: 'Example University, 2022 to 2026', screen: { wide: ['CLASS OF', '2026'], narrow: ['CLASS', 'OF', '2026'] } },
    { sample: true, name: 'Senior High School, ICT strand', line: 'Sample High School, 2020 to 2022', screen: { wide: ['2022'], narrow: ['2022'] } },
  ],

  certifications: [
    { sample: true, name: 'Responsive Web Design', line: 'Example Academy, 2025', screen: { wide: ['CERTIFIED', '2025'], narrow: ['CERT', '2025'] } },
    { sample: true, name: 'JavaScript Fundamentals', line: 'Sample Institute, 2025', screen: { wide: ['JS', '2025'], narrow: ['JS', '2025'] } },
    { sample: true, name: 'Git and GitHub Basics', line: 'Example Academy, 2024', screen: { wide: ['GIT', '2024'], narrow: ['GIT', '2024'] } },
  ],

  // The display takes turns with these at Contact.
  expressions: [
    { wide: ['SAY HI'], narrow: ['SAY', 'HI'] },
    { wide: ['SWAAARM IT!'], narrow: ['SWAAARM', 'IT!'] },
    { wide: ['MEGACOOK'], narrow: ['MEGA', 'COOK'] },
    { wide: ['LET HIM COOK'], narrow: ['LET', 'HIM', 'COOK'] },
    { wide: ['SHIP IT!'], narrow: ['SHIP', 'IT!'] },
    { wide: ['LOCKED IN'], narrow: ['LOCKED', 'IN'] },
    { wide: ['HIRE ME PLS'], narrow: ['HIRE', 'ME', 'PLS'] },
    { wide: ['NO BUGS.', 'TRUST.'], narrow: ['NO', 'BUGS.', 'TRUST.'] },
  ],
};
