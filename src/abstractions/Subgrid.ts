import type { AbxCoord, AbxHasCells, AbxOperations } from './types'

/**
 * Configuration for creating an AbxSubgrid.
 */
export type AbxSubgridConfig<
  Coord extends AbxCoord,
  Operations extends AbxOperations,
> = {
  /** Unique identifier for the subgrid */
  id: string
  /** The collection of coordinates that make up this subgrid */
  cells: readonly Coord[]
  /** Optional custom operations for the subgrid */
  operations?: Operations
  /** Human-readable label for the subgrid */
  label?: string
}

type CoordKey = string

function coordKey(coord: AbxCoord): CoordKey {
  return `${coord.row}:${coord.col}`
}

function areNeighbors(a: AbxCoord, b: AbxCoord): boolean {
  const dr = Math.abs(a.row - b.row)
  const dc = Math.abs(a.col - b.col)
  return dr + dc === 1
}

/**
 * Represents a logical subset of cells in a grid (e.g., a row, column, or custom region).
 */
export class AbxSubgrid<
  Coord extends AbxCoord,
  State,
  Operations extends AbxOperations = {},
> {
  /** The unique subgrid ID */
  readonly id: string
  /** Human-readable label */
  readonly label: string
  /** Custom operations defined for this subgrid */
  readonly operations: Operations

  private readonly coords: readonly Coord[]

  constructor(config: AbxSubgridConfig<Coord, Operations>) {
    this.id = config.id
    this.label = config.label ?? config.id
    this.coords = config.cells
    this.operations = (config.operations ?? {}) as Operations
  }

  /**
   * The coordinates belonging to this subgrid.
   */
  get cells(): readonly Coord[] {
    return this.coords
  }

  /**
   * Checks if this subgrid contains the given coordinate.
   */
  hasCell(coord: Coord): boolean {
    return this.coords.some((candidate) => {
      return candidate.row === coord.row && candidate.col === coord.col
    })
  }

  /**
   * Checks if this subgrid overlaps with another.
   */
  intersects(other: AbxSubgrid<Coord, State, AbxOperations>): boolean {
    const own = new Set(this.coords.map((coord) => coordKey(coord)))
    return other.cells.some((coord) => own.has(coordKey(coord)))
  }

  /**
   * Checks if all cells in the subgrid are orthogonally contiguous.
   */
  isConnected(): boolean {
    if (this.coords.length <= 1) {
      return true
    }

    const byKey = new Map<CoordKey, Coord>()
    for (const coord of this.coords) {
      byKey.set(coordKey(coord), coord)
    }

    const start = this.coords[0]
    const queue: Coord[] = [start]
    const seen = new Set<CoordKey>([coordKey(start)])

    while (queue.length > 0) {
      const current = queue.shift()
      if (!current) {
        break
      }

      for (const candidate of this.coords) {
        const key = coordKey(candidate)
        if (seen.has(key)) {
          continue
        }

        if (areNeighbors(current, candidate)) {
          seen.add(key)
          queue.push(candidate)
        }
      }
    }

    return seen.size === this.coords.length
  }

  /**
   * Retrieves the states of all cells in this subgrid from the given grid.
   */
  getStates(grid: AbxHasCells<Coord, State>): State[] {
    const values: State[] = []

    for (const coord of this.coords) {
      const state = grid.getCellState(coord)
      if (state !== undefined) {
        values.push(state)
      }
    }

    return values
  }

  allCellsShareValue<Value>(
    grid: AbxHasCells<Coord, State>,
    selector: (state: State) => Value,
    options?: { ignore?: (value: Value) => boolean },
  ): { matches: boolean; value: Value | null } {
    const states = this.getStates(grid)
    if (states.length !== this.coords.length || states.length === 0) {
      return { matches: false, value: null }
    }

    const firstValue = selector(states[0])
    if (options?.ignore?.(firstValue)) {
      return { matches: false, value: null }
    }

    const matches = states.every((state) => Object.is(selector(state), firstValue))
    return {
      matches,
      value: matches ? firstValue : null,
    }
  }
}
