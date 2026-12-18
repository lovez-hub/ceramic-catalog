import { createTheme } from '@mantine/core';

export const theme = createTheme({
  fontFamily: '"Onest Variable", system-ui, sans-serif',
  headings: {
    fontFamily: '"Playfair Display Variable", Georgia, serif',
    fontWeight: '600',
  },
  primaryColor: 'clay',
  primaryShade: 7,
  defaultRadius: 'md',
  colors: {
    clay: [
      '#fcf1ea', '#f5e0d1', '#ebc6ae', '#dfa98a', '#d18c68',
      '#c4754f', '#b86643', '#a05235', '#85442d', '#6c3624',
    ],
  },
});
