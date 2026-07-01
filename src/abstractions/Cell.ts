import type { AbxCoord, AbxOperations } from './types'

/**
 * Configuration for creating an AbxCell.
 */
export type AbxCellConfig<
  Coord extends AbxCoord,
  State,
  Operations extends AbxOperations,
> = {
  /** The coordinate of the cell in the grid */
  coordinate: Coord
  /** The initial state of the cell */
  initialState: State
  /** Optional custom operations for the cell */
  operations?: Operations
}

/**
 * Represents an individual cell in a grid. 
 * Manages its own state and history of state changes.
 */
export class AbxCell<
  Coord extends AbxCoord,
  State,
  Operations extends AbxOperations = {},
> {
  /** The coordinate of this cell */
  readonly coordinate: Coord
  /** Custom operations defined for this cell */
  readonly operations: Operations

  private _state: State
  private readonly initialState: State
  private readonly _history: State[]

  constructor(config: AbxCellConfig<Coord, State, Operations>) {
    this.coordinate = config.coordinate
    this.initialState = config.initialState
    this._state = config.initialState
    this.operations = (config.operations ?? {}) as Operations
    this._history = [config.initialState]
  }

  /**
   * The current state of the cell.
   */
  get state(): State {
    return this._state
  }

  /**
   * The history of states this cell has been in.
   */
  get history(): readonly State[] {
    return this._history
  }

  /**
   * Updates the state of the cell.
   * @param nextState The new state to set.
   * @param options Configuration for the update.
   */
  setState(nextState: State, options?: { trackHistory?: boolean }) {
    this._state = nextState

    if (options?.trackHistory === false) {
      return
    }

    this._history.push(nextState)
  }

  /**
   * Resets the cell to its initial state.
   */
  resetState(options?: { trackHistory?: boolean }) {
    this.setState(this.initialState, options)
  }

  /**
   * Serializes the cell state to a JSON-compatible object.
   */
  toJSON() {
    return {
      coordinate: this.coordinate,
      state: this._state,
      history: this._history,
    }
  }
}
