import { AbxPlayer } from './Player'

/**
 * Configuration for creating an AbxAction.
 */
export type AbxActionConfig<
  GameType,
  Payload,
  PlayerType extends AbxPlayer<unknown>,
  Result,
> = {
  /** Unique ID for this action instance */
  id: string
  /** The name of the action type (e.g., 'MovePiece') */
  name: string
  /** The player who is performing the action */
  player: PlayerType
  /** The data required to perform the action */
  payload: Payload
  /** Optional timestamp when the action was created */
  timestamp?: Date
  /** The logic to apply when the action is executed */
  execute: (game: GameType, payload: Payload, player: PlayerType) => Result
}

/**
 * Represents a command that can be applied to a game.
 * Uses the Command pattern to encapsulate state transformations.
 */
export class AbxAction<
  GameType,
  Payload,
  PlayerType extends AbxPlayer<unknown>,
  Result = void,
> {
  /** The unique action ID */
  readonly id: string
  /** The name of this action */
  readonly name: string
  /** The player who initiated this action */
  readonly player: PlayerType
  /** The data associated with this action */
  readonly payload: Payload
  /** The time this action was created */
  readonly timestamp: Date

  private readonly executeAction: (
    game: GameType,
    payload: Payload,
    player: PlayerType,
  ) => Result

  constructor(config: AbxActionConfig<GameType, Payload, PlayerType, Result>) {
    this.id = config.id
    this.name = config.name
    this.player = config.player
    this.payload = config.payload
    this.timestamp = config.timestamp ?? new Date()
    this.executeAction = config.execute
  }

  /**
   * Applies the action to the given game instance.
   */
  apply(game: GameType): Result {
    return this.executeAction(game, this.payload, this.player)
  }
}

/**
 * Helper to generate a unique action ID.
 */
export function createActionId(prefix = 'action'): string {
  const random = Math.random().toString(36).slice(2, 10)
  return `${prefix}-${Date.now()}-${random}`
}
