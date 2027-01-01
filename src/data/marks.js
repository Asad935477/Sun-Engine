// One mark for every machine. Same grid, same 45 degree cuts, red only where it is hot.
const blade = '<path d="M50 42V20L68 2V24Z"/>';
export const MARKS = {
  dial: '<path d="M8 80 52 24V80Z"/><path d="M58 80V68L70 56V36L82 48V68L70 80Z"/><path d="M8 86H88V88H8Z"/>',
  field:
    '<path d="M8 56 32 32 40 40 16 64Z"/><path d="M28 72 52 48 60 56 36 80Z"/><path d="M48 88 72 64 80 72 56 96Z"/><path class="hot" d="M64 8H80L88 16V32L80 40H72L56 24V16Z"/>',
  tower:
    '<path class="hot" d="M36 4H60L68 12V28L60 36H36L28 28V12Z"/><path d="M40 40H56L60 92H36Z"/><path d="M22 92 32 42H34L28 92ZM74 92 64 42H62L68 92Z"/>',
  tanks:
    '<path class="hot" d="M16 16H46V80H16L8 72V24Z"/><path d="M50 60H88V72L80 80H50Z"/><path d="M50 16H80L88 24V56H86V25L79 18H50Z"/>',
  steam:
    '<path d="M8 28 20 16V80L8 92Z"/><path class="hot" d="M26 16 38 4V68L26 80Z"/><path d="M44 28 56 16V80L44 92Z"/><path class="hot" d="M62 16 74 4V68L62 80Z"/><path d="M80 26 88 18V82L80 90Z"/>',
  turbine: [0, 60, 120, 180, 240, 300].map((a) => `<g transform="rotate(${a} 48 48)">${blade}</g>`).join(''),
  cooler: '<path d="M10 92 32 40 24 4H46V92H40V52L24 92Z"/><path d="M86 92 64 40 72 4H50V92H56V52L72 92Z"/>',
  well: '<path d="M4 12H18V32H30V52H42V72H46V88H28V68H16V48H4Z"/><path d="M92 12H78V32H66V52H54V72H50V88H68V68H80V48H92Z"/><path d="M24 12H72V14H24Z"/>',
};
