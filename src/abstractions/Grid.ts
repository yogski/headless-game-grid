import { AbxCell } from './Cell'
import { AbxSubgrid } from './Subgrid'
import type { AbxCoord, AbxHasCells, AbxHistorySnapshot, AbxOperations } from './types'

type RowFactory<
  Coord extends AbxCoord,
  State,
  CellOperations extends AbxOperations,
> = (row: number, col: number) => AbxCell<Coord, State, CellOperations>

/**
 * Configuration for creating an AbxGrid.
 */
export type AbxGridConfig<
  Coord extends AbxCoord,
  State,
  CellOperations extends AbxOperations,
  GridOperations extends AbxOperations,
  SubgridOperations extends AbxOperations,
> = {
  /** The width of the grid (number of columns) */
  width: number
  /** The height of the grid (number of rows) */
  height: number
  /** A factory function to create cells for each position */
  cellFactory: RowFactory<Coord, State, CellOperations>
  /** Optional custom operations for the grid */
  operations?: GridOperations
  /** Optional subgrids to register on initialization */
  subgrids?: readonly AbxSubgrid<Coord, State, SubgridOperations>[]
}

function snapshotEquals<State>(
  left: AbxHistorySnapshot<State>,
  right: AbxHistorySnapshot<State>,
): boolean {
  if (left.length !== right.length) {
    return false
  }

  for (let row = 0; row < left.length; row += 1) {
    if (left[row].length !== right[row].length) {
      return false
    }

    for (let col = 0; col < left[row].length; col += 1) {
      if (!Object.is(left[row][col], right[row][col])) {
        return false
      }
    }
  }

  return true
}

/**
 * Represents a 2D grid of cells. 
 * Manages grid layout, cell access, history (undo/redo), and subgrids.
 */
export class AbxGrid<
  Coord extends AbxCoord,
  State,
  CellOperations extends AbxOperations = {},
  GridOperations extends AbxOperations = {},
  SubgridOperations extends AbxOperations = {},
> implements AbxHasCells<Coord, State>
{
  /** The width of the grid */
  readonly width: number
  /** The height of the grid */
  readonly height: number
  /** Custom operations defined for this grid */
  readonly operations: GridOperations

  private readonly matrix: AbxCell<Coord, State, CellOperations>[][]
  private readonly subgridById: Map<string, AbxSubgrid<Coord, State, SubgridOperations>>
  private readonly past: AbxHistorySnapshot<State>[]
  private readonly future: AbxHistorySnapshot<State>[]
  private readonly listeners: Set<(grid: this) => void>

  constructor(
    config: AbxGridConfig<
      Coord,
      State,
      CellOperations,
      GridOperations,
      SubgridOperations
    >,
  ) {
    this.width = config.width
    this.height = config.height
    this.operations = (config.operations ?? {}) as GridOperations
    this.subgridById = new Map()
    this.past = []
    this.future = []
    this.listeners = new Set()

    this.matrix = []
    for (let row = 0; row < this.height; row += 1) {
      const outputRow: AbxCell<Coord, State, CellOperations>[] = []
      for (let col = 0; col < this.width; col += 1) {
        outputRow.push(config.cellFactory(row, col))
      }
      this.matrix.push(outputRow)
    }

    for (const subgrid of config.subgrids ?? []) {
      this.registerSubgrid(subgrid)
    }

    this.past.push(this.snapshot())
  }

  /**
   * The 2D matrix of cells in the grid.
   */
  get cells(): readonly (readonly AbxCell<Coord, State, CellOperations>[])[] {
    return this.matrix
  }

  /**
   * The history of grid snapshots.
   */
  get history(): readonly AbxHistorySnapshot<State>[] {
    return this.past
  }

  /**
   * Whether the grid can perform an undo operation.
   */
  get canUndo(): boolean {
    return this.past.length > 1
  }

  /**
   * Whether the grid can perform a redo operation.
   */
  get canRedo(): boolean {
    return this.future.length > 0
  }

  /**
   * Gets a cell at the given coordinate.
   */
  getCell(coord: Coord): AbxCell<Coord, State, CellOperations> | undefined {
    return this.matrix[coord.row]?.[coord.col]
  }

  /**
   * Gets the state of a cell at the given coordinate.
   */
  getCellState(coord: Coord): State | undefined {
    return this.getCell(coord)?.state
  }

  /**
   * Updates the state of a cell at the given coordinate.
   * @param coord The coordinate of the cell.
   * @param nextState The new state.
   * @param options Configuration for the update.
   */
  setCellState(
    coord: Coord,
    nextState: State,
    options?: { trackHistory?: boolean; trackCellHistory?: boolean },
  ): boolean {
    const cell = this.getCell(coord)
    if (!cell) {
      return false
    }

    const changed = !Object.is(cell.state, nextState)
    if (!changed) {
      return false
    }

    cell.setState(nextState, { trackHistory: options?.trackCellHistory })

    if (options?.trackHistory !== false) {
      this.recordHistory()
    }

    return true
  }

  /**
   * Resets all cells in the grid to states provided by a factory function.
   */
  resetCells(
    createState: (coord: Coord) => State,
    options?: { trackHistory?: boolean; trackCellHistory?: boolean },
  ) {
    for (let row = 0; row < this.height; row += 1) {
      for (let col = 0; col < this.width; col += 1) {
        const coord = this.matrix[row][col].coordinate
        const nextState = createState(coord)
        this.matrix[row][col].setState(nextState, {
          trackHistory: options?.trackCellHistory,
        })
      }
    }

    if (options?.trackHistory !== false) {
      this.recordHistory()
    }
  }

  /**
   * Performs multiple updates to the grid and records a single history entry.
   */
  transact(work: () => void) {
    work()
    this.recordHistory()
  }

  /**
   * Reverts the grid state to the previous snapshot in history.
   */
  undo(): boolean {
    if (this.past.length <= 1) {
      return false
    }

    const current = this.past.pop()
    if (!current) {
      return false
    }

    this.future.push(current)
    const previous = this.past[this.past.length - 1]
    this.restore(previous)
    return true
  }

  /**
   * Re-applies a previously undone snapshot.
   */
  redo(): boolean {
    const next = this.future.pop()
    if (!next) {
      return false
    }

    this.past.push(next)
    this.restore(next)
    return true
  }

  /**
   * Clears the grid history and records the current state as the new baseline.
   */
  resetHistory() {
    this.past.length = 0
    this.future.length = 0
    this.past.push(this.snapshot())
  }

  /**
   * Registers a subgrid for easier access.
   */
  registerSubgrid(subgrid: AbxSubgrid<Coord, State, SubgridOperations>) {
    this.subgridById.set(subgrid.id, subgrid)
  }

  /**
   * Gets a registered subgrid by its ID.
   */
  getSubgrid(id: string): AbxSubgrid<Coord, State, SubgridOperations> | undefined {
    return this.subgridById.get(id)
  }

  /**
   * Gets all registered subgrids.
   */
  getSubgrids(): readonly AbxSubgrid<Coord, State, SubgridOperations>[] {
    return [...this.subgridById.values()]
  }

  /**
   * Returns a snapshot of all cell states in the grid.
   */
  snapshot(): AbxHistorySnapshot<State> {
    return this.matrix.map((row) => row.map((cell) => cell.state))
  }

  /**
   * Subscribes to grid changes.
   * @param listener - A function called whenever history is recorded or restored.
   * @returns A function to unsubscribe.
   */
  subscribe(listener: (grid: this) => void): () => void {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  private notify() {
    for (const listener of this.listeners) {
      listener(this)
    }
  }

  /**
   * Gets all adjacent cells for a given coordinate.
   * By default, includes orthogonal neighbors only.
   */
  getNeighbors(
    coord: Coord,
    options?: { includeDiagonals?: boolean },
  ): AbxCell<Coord, State, CellOperations>[] {
    const neighbors: AbxCell<Coord, State, CellOperations>[] = []
    const deltas = [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
    ]

    if (options?.includeDiagonals) {
      deltas.push([-1, -1], [-1, 1], [1, -1], [1, 1])
    }

    for (const [dr, dc] of deltas) {
      const neighbor = this.getCell({
        row: coord.row + dr,
        col: coord.col + dc,
      } as Coord)
      if (neighbor) {
        neighbors.push(neighbor)
      }
    }

    return neighbors
  }

  /**
   * Finds all cells that match a given predicate.
   */
  findCells(
    predicate: (cell: AbxCell<Coord, State, CellOperations>) => boolean,
  ): AbxCell<Coord, State, CellOperations>[] {
    const results: AbxCell<Coord, State, CellOperations>[] = []
    for (const row of this.matrix) {
      for (const cell of row) {
        if (predicate(cell)) {
          results.push(cell)
        }
      }
    }
    return results
  }

  /**
   * Serializes the grid state.
   */
  toJSON() {
    return {
      width: this.width,
      height: this.height,
      cells: this.snapshot(),
      past: this.past,
      future: this.future,
    }
  }

  /**
   * Restores the grid state from a generic object.
   */
  fromJSON(data: {
    cells?: AbxHistorySnapshot<State>
    past?: AbxHistorySnapshot<State>[]
    future?: AbxHistorySnapshot<State>[]
  }) {
    if (data.cells) {
      this.restore(data.cells)
    }

    if (data.past) {
      this.past.length = 0
      this.past.push(...data.past)
    }

    if (data.future) {
      this.future.length = 0
      this.future.push(...data.future)
    }
  }

  private restore(snapshot: AbxHistorySnapshot<State>) {
    for (let row = 0; row < this.height; row += 1) {
      for (let col = 0; col < this.width; col += 1) {
        const cell = this.matrix[row][col]
        cell.setState(snapshot[row][col], { trackHistory: false })
      }
    }
    this.notify()
  }

  private recordHistory() {
    const next = this.snapshot()
    const previous = this.past[this.past.length - 1]

    if (previous && snapshotEquals(previous, next)) {
      return
    }

    this.past.push(next)
    this.future.length = 0
    this.notify()
  }
}
