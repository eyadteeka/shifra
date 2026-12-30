// شعارات البطاقات المكشوفة: حيوانات مرمزة بزخارف هندسية، بلا عيون ولا ملامح ولا علاقة لها بالكلمة.
import { shuffle } from './game.js'

export const ANIMALS = `
  camel horse deer elephant giraffe kangaroo eagle duck fish dolphin whale shark turtle llama ram goat
  rooster peacock flamingo swan scorpion lizard snake butterfly cat dog leopard rhino bat bison
  hedgehog ox squirrel zebra crab crow
`
  .trim()
  .split(/\s+/)

// عشوائية ثابتة من رقم اللعبة: كل الهواتف ترى الحيوان نفسه على البطاقة نفسها.
function seeded(text) {
  let n = 7
  for (const c of text) n = (Math.imul(n, 31) + c.codePointAt(0)) >>> 0
  return () => {
    n = (Math.imul(n, 1664525) + 1013904223) >>> 0
    return n / 2 ** 32
  }
}

/** حيوان كل بطاقة في هذه اللعبة. عددها يكفي لوح 6×6 بلا تكرار. */
export function emblems(gameId = '') {
  const files = shuffle(ANIMALS, seeded(gameId)).map((name) => `./art/${name}.svg`)
  return (index) => files[index % files.length]
}
