export const FPS = 30;
export const WIDTH = 1920;
export const HEIGHT = 1080;
export const TOTAL_DURATION_FRAMES = 5400; // 3 minutes = 180s * 30fps

export const THEME = {
  lime: '#C6FF00',
  limeAlt: '#BFFF00',
  black: '#0B0B0B',
  white: '#FFFFFF',
  grey: '#6E6E6E',
  muted: '#9DB3A3',
  line: '#E8EBE4',
  forestTop: '#07140C',
  forestBottom: '#0E2616',
  greenPrimary: '#3FB950',
  greenBgTop: '#C5E27A',
  greenBgBottom: '#A9D26A',
  sheet: '#F3F5EF',
  danger: '#E5484D',
  dangerBg: '#FEE5E5',
  warning: '#FF9500',
  warningBg: '#FFF4E5',
  successBg: '#E6F7EB',
};

export const SCENES = [
  { id: 'act1', title: 'Intro & Problem', start: 0, duration: 750 },         // 0:00 - 0:25
  { id: 'act2', title: 'Architecture', start: 750, duration: 900 },          // 0:25 - 0:55
  { id: 'act3', title: 'Payment Flow UI', start: 1650, duration: 1050 },     // 0:55 - 1:30
  { id: 'act4', title: 'Recovery Engine', start: 2700, duration: 1350 },     // 1:30 - 2:15
  { id: 'act5', title: 'Passport & Treasury', start: 4050, duration: 750 },  // 2:15 - 2:40
  { id: 'act6', title: 'Tests & Closing', start: 4800, duration: 600 },      // 2:40 - 3:00
] as const;
