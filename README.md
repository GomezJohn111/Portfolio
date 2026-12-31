# Portfolio

Personal portfolio of John Andre B. Gomez. The whole site is drawn on one flip-dot display. Plain HTML, CSS and JavaScript with no build step: open `index.html`.

- `js/board.js`: the display, its 5 x 7 letters, and what it draws for each section
- `js/script.js`: navbar, project and year pickers, corner knob
- `js/meter.js`: live public GitHub activity (no key; GitHub allows 60 requests an hour per visitor)
- `js/typing.js`: typing test with synthesized key sounds
- `css/style.css`: all styles
- `assets/`: cursors and self-hosted fonts, each font with its license

To add a project or a year, copy an `.item` in `index.html`. Its `data-board` is the word the display shows.

Before publishing: fill in the two "Add year" entries under Experience.
