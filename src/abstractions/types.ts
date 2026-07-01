export type AbxCoord = Readonly<{
  row: number
  col: number
}>

/**
 * Represents a generic operation that can be performed on a grid, cell, or player.
 */
export type AbxOperation = (...args: any[]) => unknown
/**
 * A collection of named operations.
 */
export type AbxOperations = Record<string, AbxOperation>

/**
 * A snapshot of the grid state at a point in time.
 */
export type AbxHistorySnapshot<State> = State[][]

/**
 * Interface for objects that contain cells.
 */
export interface AbxHasCells<Coord extends AbxCoord, State> {
  /**
   * Gets the state of a cell at the given coordinate.
   */
  getCellState(coord: Coord): State | undefined
}
