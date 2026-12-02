// ✎ Edit these! Each lantern in the garden opens one of these messages.
// Make them yours: shared jokes, the first place you met, the thing she says that you love.
export type Memory = { title: string; lines: string[]; signature?: string }

export const MEMORIES: Memory[] = [
  {
    title: 'Every beautiful place needs its favorite person.',
    lines: ['And this kingdom was made with one very special person in mind.'],
    signature: 'Your King',
  },
  {
    title: 'Where it all began',
    lines: ['Somewhere between our first hello and our first laugh, my whole world quietly rearranged itself around you.'],
  },
  {
    title: 'The little things',
    lines: ['I love the small things most: the way you light up, the way you say my name, the way an ordinary day feels softer with you in it.'],
  },
  {
    title: 'A little piece of home',
    lines: ['You carry a whole homeland in your heart, and you let me stand inside it. I hope this garden feels a little like home to you.'],
  },
]

export const FINALE = {
  eyebrow: 'ONE YEAR OF US',
  title: 'Happy first anniversary, Lin.',
  lines: ['One year down, and I would choose you again in every season: every spring bloom and every quiet winter night.'],
  signature: 'Your King',
}

export const HERO_NAME = 'Lin'
export const ANNIVERSARY = 'December 1'
