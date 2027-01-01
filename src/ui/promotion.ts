import type { Color, PromotionType, Square } from '../rules'

type ChoosePromotion = (color: Color, square: Square) => Promise<PromotionType | null>

/**
 * Asks what the pawn that arrives on `square` becomes. Gives null when the player
 * cancels. Until #17 builds the choice, the answer is always a queen.
 */
export const choosePromotion: ChoosePromotion = async () => 'queen'
