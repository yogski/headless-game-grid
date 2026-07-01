import { AbxAction } from './Action'
import { AbxPlayer } from './Player'
import { AbxGame } from './Game'

/**
 * A validator for game actions.
 * Allows checking if an action is legal before it is applied.
 */
export type AbxActionValidator<
  GameType extends AbxGame<any, any, any, any, any>,
  Payload,
  PlayerType extends AbxPlayer<unknown>,
> = (game: GameType, action: AbxAction<GameType, Payload, PlayerType, any>) => {
  isValid: boolean
  message?: string
}

/**
 * A validator for game state transitions.
 */
export type AbxStateValidator<GameState extends string> = (
  from: GameState,
  to: GameState
) => {
  isValid: boolean
  message?: string
}
