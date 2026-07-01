import type { AbxOperations } from './types'

/**
 * Configuration for creating an AbxPlayer.
 */
export type AbxPlayerConfig<
  SymbolType,
  Operations extends AbxOperations,
> = {
  /** Unique identifier for the player */
  id: string
  /** Display name for the player */
  name: string
  /** A symbol or icon representing the player (e.g., 'X', 'O') */
  symbol: SymbolType
  /** Optional custom operations for the player */
  operations?: Operations
}

/**
 * Represents a player in a game.
 */
export class AbxPlayer<SymbolType, Operations extends AbxOperations = {}> {
  /** The player's unique ID */
  readonly id: string
  /** The player's name */
  readonly name: string
  /** The player's representation symbol */
  readonly symbol: SymbolType
  /** Custom operations defined for this player */
  readonly operations: Operations

  constructor(config: AbxPlayerConfig<SymbolType, Operations>) {
    this.id = config.id
    this.name = config.name
    this.symbol = config.symbol
    this.operations = (config.operations ?? {}) as Operations
  }
}
