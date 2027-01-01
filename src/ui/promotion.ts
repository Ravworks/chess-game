import type { Color, PromotionType, Square } from '../rules'
import { drawPiece } from './pieces'
import './promotion.css'

// The first one is on the square of the pawn, and the keyboard starts there.
const choices: readonly PromotionType[] = ['queen', 'rook', 'bishop', 'knight']

/**
 * Asks what the pawn that arrives on `square` becomes. Gives null when the player
 * cancels, by pressing Escape or clicking anywhere else. Until then, the rest of the
 * page does not respond.
 */
export function choosePromotion(
  color: Color,
  square: Square,
): Promise<PromotionType | null> {
  const dialog = document.createElement('dialog')
  dialog.className = 'promotion'
  dialog.ariaLabel = 'Choose a piece'
  const place = () => placeAt(dialog, square)

  return new Promise((resolve) => {
    // Answers at once, so that the next click already finds the game up to date.
    // Doing this twice is harmless.
    function finish(choice: PromotionType | null): void {
      window.removeEventListener('resize', place)
      window.removeEventListener('scroll', place)
      // Not with close(), which gives the focus back to the button that had it before.
      // An Enter that is held too long would then press that one, such as "New game".
      dialog.remove()
      resolve(choice)
    }

    for (const type of choices) {
      const button = document.createElement('button')
      button.type = 'button'
      button.ariaLabel = type.charAt(0).toUpperCase() + type.slice(1)
      button.append(drawPiece({ color, type }))
      button.addEventListener('click', (event) => {
        // The second half of a double click on the square is not yet a choice.
        if (event.detail !== 2) finish(type)
      })
      // The mouse and the keyboard share one mark, so that only one choice stands out.
      // Not on mouseenter: that also comes when the choice opens under a still mouse.
      button.addEventListener('mousemove', () => button.focus())
      dialog.append(button)
    }

    // Everything outside the buttons counts as the dialog itself.
    dialog.addEventListener('mousedown', (event) => {
      if (event.button === 0 && event.target === dialog) finish(null)
    })
    dialog.addEventListener('cancel', () => finish(null)) // Escape
    dialog.addEventListener('close', () => finish(null)) // closed in any other way
    window.addEventListener('resize', place)
    window.addEventListener('scroll', place) // in a small window

    document.body.append(dialog)
    place()
    dialog.showModal()
  })
}

// Puts the choices in a column that starts on the square and runs over the board.
function placeAt(dialog: HTMLElement, name: Square): void {
  const square = document.querySelector(`[data-square="${name}"]`)
  if (!square) throw new Error(`There is no square ${name}`)
  const { left, top, bottom, width: size } = square.getBoundingClientRect()
  const length = size * choices.length
  const goesDown = top + length <= window.innerHeight

  dialog.classList.toggle('upwards', !goesDown)
  dialog.style.setProperty('--choice-size', `${size}px`)
  dialog.style.left = `${left}px`
  dialog.style.top = `${goesDown ? top : bottom - length}px`
}
