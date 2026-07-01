import { AbxAction } from './Action'
import { AbxGrid } from './Grid'
import { AbxPlayer } from './Player'
import type { AbxActionValidator, AbxStateValidator } from './Validator'
import type { AbxCoord, AbxOperations } from './types'

/**
 * Configuration for creating an AbxGame.
 */
export type AbxGameConfig<
  Coord extends AbxCoord,
  CellState,
  PlayerType extends AbxPlayer<unknown>,
  GameState extends string,
  GameOperations extends AbxOperations,
> = {
  /** The grid instance to use for the game */
  grid: AbxGrid<Coord, CellState>
  /** The players participating in the game */
  players: readonly PlayerType[]
  /** The initial state of the game engine (e.g., 'playing', 'finished') */
  initialState: GameState
  /** Optional custom operations for the game */
  operations?: GameOperations
}

/**
 * Represents a turn-based game loop.
 * Coordinates between a grid, multiple players, and game actions.
 */
export class AbxGame<
  Coord extends AbxCoord,
  CellState,
  PlayerType extends AbxPlayer<unknown>,
  GameState extends string,
  GameOperations extends AbxOperations = {},
> {
  /** The grid instance for this game */
  readonly grid: AbxGrid<Coord, CellState>
  /** The players in this game */
  readonly players: readonly PlayerType[]
  /** Custom operations for this game */
  readonly operations: GameOperations

  /** Number of turns taken since the game started */
  turnCounter: number
  /** Current state of the game engine */
  state: GameState
  protected currentPlayerIndex: number
  protected readonly actionLog: AbxAction<this, unknown, PlayerType, unknown>[]
  private readonly listeners: Set<(game: this) => void>
  private readonly actionValidators: Map<string, AbxActionValidator<this, any, PlayerType>>
  private stateValidator?: AbxStateValidator<GameState>

  constructor(
    config: AbxGameConfig<
      Coord,
      CellState,
      PlayerType,
      GameState,
      GameOperations
    >,
  ) {
    if (config.players.length === 0) {
      throw new Error('A game must contain at least one player.')
    }

    this.grid = config.grid
    this.players = config.players
    this.turnCounter = 0
    this.currentPlayerIndex = 0
    this.state = config.initialState
    this.operations = (config.operations ?? {}) as GameOperations
    this.actionLog = []
    this.listeners = new Set()
    this.actionValidators = new Map()
  }

  /**
   * Registers a validator for a specific action name.
   */
  registerActionValidator<Payload>(
    actionName: string,
    validator: AbxActionValidator<this, Payload, PlayerType>
  ) {
    this.actionValidators.set(actionName, validator)
  }

  /**
   * Sets a validator for state transitions.
   */
  setStateValidator(validator: AbxStateValidator<GameState>) {
    this.stateValidator = validator
  }

  /**
   * The player whose turn it current is.
   */
  get currentPlayer(): PlayerType {
    return this.players[this.currentPlayerIndex]
  }

  /**
   * A history of all actions performed in the game.
   */
  get actions(): readonly AbxAction<this, unknown, PlayerType, unknown>[] {
    return this.actionLog
  }

  /**
   * Sets the game state.
   */
  setState(nextState: GameState) {
    if (this.stateValidator) {
      const { isValid, message } = this.stateValidator(this.state, nextState)
      if (!isValid) {
        throw new Error(message || `Invalid state transition from ${this.state} to ${nextState}`)
      }
    }
    this.state = nextState
    this.notify()
  }

  /**
   * (Re)starts the game.
   */
  startGame(state: GameState) {
    this.state = state
    this.turnCounter = 0
    this.currentPlayerIndex = 0
    this.actionLog.length = 0
    this.notify()
  }

  /**
   * Executes an action in the game.
   */
  makeAction<Payload, Result>(
    action: AbxAction<this, Payload, PlayerType, Result>,
    options?: {
      enforceCurrentPlayer?: boolean
      advanceTurn?: boolean
      trackGridHistory?: boolean
    },
  ): Result {
    if (options?.enforceCurrentPlayer !== false && action.player.id !== this.currentPlayer.id) {
      throw new Error('Action player does not match current player.')
    }

    const validator = this.actionValidators.get(action.name)
    if (validator) {
      const { isValid, message } = validator(this, action)
      if (!isValid) {
        throw new Error(message || `Action ${action.name} is invalid`)
      }
    }

    let result: Result
    const apply = () => {
      result = action.apply(this)
    }

    if (options?.trackGridHistory === false) {
      apply()
    } else {
      this.grid.transact(apply)
    }

    this.actionLog.push(action as AbxAction<this, unknown, PlayerType, unknown>)
    this.turnCounter += 1

    if (options?.advanceTurn !== false) {
      this.advanceTurn()
    }

    this.notify()
    return result!
  }

  /**
   * Adds a listener for game state changes.
   */
  subscribe(listener: (game: this) => void): () => void {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  /**
   * Notifies all registered listeners.
   */
  protected notify() {
    for (const listener of this.listeners) {
      listener(this)
    }
  }

  /**
   * Resets the game to a given state.
   */
  reset(state: GameState) {
    this.startGame(state)
  }

  /**
   * Advances the turn to the next player.
   */
  protected advanceTurn() {
    this.currentPlayerIndex = (this.currentPlayerIndex + 1) % this.players.length
  }

  /**
   * Serializes the game state.
   */
  toJSON() {
    return {
      grid: this.grid.toJSON(),
      turnCounter: this.turnCounter,
      state: this.state,
      currentPlayerIndex: this.currentPlayerIndex,
    }
  }

  /**
   * Restores the game state.
   */
  fromJSON(data: {
    grid?: Parameters<AbxGrid<Coord, CellState, any, any, any>['fromJSON']>[0]
    turnCounter?: number
    state?: GameState
    currentPlayerIndex?: number
  }) {
    if (data.grid) {
      this.grid.fromJSON(data.grid)
    }
    if (data.turnCounter !== undefined) {
      this.turnCounter = data.turnCounter
    }
    if (data.state !== undefined) {
      this.state = data.state
    }
    if (data.currentPlayerIndex !== undefined) {
      this.currentPlayerIndex = data.currentPlayerIndex
    }
  }
}
