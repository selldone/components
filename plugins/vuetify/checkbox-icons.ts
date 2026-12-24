/**
 * ☑️ Checkbox of the web apps: a rounded box that fills with the control's color.
 * The check and the dash are holes (drawn the other way round), so every color and dark mode keep their contrast.
 */
const BOX =
  "M7.56 2H16.44A5.56 5.56 0 0 1 22 7.56V16.44A5.56 5.56 0 0 1 16.44 22H7.56A5.56 5.56 0 0 1 2 16.44V7.56A5.56 5.56 0 0 1 7.56 2Z";

export const checkboxIcons = {
  checkboxOn: `svg:${BOX}M8.43 11.72A0.9 0.9 0 0 0 7.15 13L9.92 15.77A0.9 0.9 0 0 0 11.21 15.75L16.86 9.86A0.9 0.9 0 0 0 15.56 8.61L10.54 13.84Z`,
  checkboxOff: `svg:${BOX}M7.56 3.67A3.89 3.89 0 0 0 3.67 7.56V16.44A3.89 3.89 0 0 0 7.56 20.33H16.44A3.89 3.89 0 0 0 20.33 16.44V7.56A3.89 3.89 0 0 0 16.44 3.67Z`,
  checkboxIndeterminate: `svg:${BOX}M7.8 11.1A0.9 0.9 0 0 0 7.8 12.9H16.2A0.9 0.9 0 0 0 16.2 11.1Z`,
};
