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
  ],

  experience: [
  ],

  education: [
  ],

  certifications: [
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
