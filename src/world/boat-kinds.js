// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The sizes of the boats in boats.js. They stand here by themselves because the game needs them at once and the models a little later.
// Each kind with its length and beam, its group in the city files (0 motorboat, 1 with a mast, 2 yacht), the shortest and the
// longest boat that is drawn with it, and how often it is picked among those that fit.
export const KINDS = [
  ['dinghy', 3.8, 1.7, 0, 0, 4.4, 1],
  ['runabout', 6.15, 2.35, 0, 4.2, 7.6, 3],
  ['covered', 7.15, 2.5, 0, 5.4, 8.6, 2],
  ['cruiser', 8.5, 2.9, 0, 6.6, 20, 4],
  ['trawler', 10.95, 3.95, 0, 9, 20, 2],
  ['daysailer', 5.7, 2.15, 1, 0, 7.2, 4],
  ['sloop', 9, 3.05, 1, 6.4, 11, 4],
  ['cruisingSloop', 11.9, 3.95, 1, 9.6, 20, 4],
  ['ketch', 15.1, 4.25, 1, 12.5, 30, 2],
  ['troller', 11.8, 4.1, 1, 10, 16, 1],
  ['sedan', 13.75, 4.25, 2, 0, 15.5, 3],
  ['yacht', 18.65, 4.95, 2, 14, 24, 3],
  ['tallYacht', 28.1, 6.55, 2, 21.5, 99, 1],
];
export const HULLS = ['#24476f', '#8c1f1f', '#1d1f22', '#2f6b5a', '#e9e9e6', '#e9e9e6', '#d8dcde', '#3a5d86', '#efeee9', '#1f2c40', '#e4e0d2', '#5c7f8c'];
