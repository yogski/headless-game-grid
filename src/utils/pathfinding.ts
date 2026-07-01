import type { AbxCoord } from '../abstractions/types'
import type { AbxGrid } from '../abstractions/Grid'
import { AbxCell } from '../abstractions/Cell'

/**
 * A utility class for pathfinding on an AbxGrid.
 * Supports A* and BFS algorithms.
 */
export class AbxPathfinder<
  Coord extends AbxCoord,
  State,
  CellOperations extends Record<string, any> = {},
> {
  constructor(private readonly grid: AbxGrid<Coord, State, CellOperations, any, any>) {}

  /**
   * Finds a path between start and end coordinates using the A* algorithm.
   * Best for weighted paths or when a heuristic is available.
   * 
   * @param start - The starting coordinate or cell.
   * @param end - The target coordinate or cell.
   * @param options - Configuration for pathfinding.
   * @returns An array of cells forming the path, or null if no path found.
   */
  findPath(
    start: Coord | AbxCell<Coord, State, CellOperations>,
    end: Coord | AbxCell<Coord, State, CellOperations>,
    options?: {
      includeDiagonals?: boolean
      isWalkable?: (cell: AbxCell<Coord, State, CellOperations>) => boolean
      getCost?: (from: AbxCell<Coord, State, CellOperations>, to: AbxCell<Coord, State, CellOperations>) => number
    },
  ): AbxCell<Coord, State, CellOperations>[] | null {
    const isWalkable = options?.isWalkable ?? (() => true)
    const getCost = options?.getCost ?? (() => 1)
    
    const startObj = start instanceof AbxCell ? start : this.grid.getCell(start)
    const endObj = end instanceof AbxCell ? end : this.grid.getCell(end)
    
    if (!startObj || !endObj || !isWalkable(startObj) || !isWalkable(endObj)) {
      return null
    }

    const startCoord = startObj.coordinate
    const endCoord = endObj.coordinate

    const openSet: AbxCell<Coord, State, CellOperations>[] = [startObj]
    const cameFrom = new Map<string, AbxCell<Coord, State, CellOperations>>()
    
    const gScore = new Map<string, number>()
    gScore.set(this.coordToKey(startCoord), 0)
    
    const fScore = new Map<string, number>()
    fScore.set(this.coordToKey(startCoord), this.heuristic(startCoord, endCoord))

    while (openSet.length > 0) {
      let currentIdx = 0
      let lowestF = Infinity
      
      for (let i = 0; i < openSet.length; i++) {
        const score = fScore.get(this.coordToKey(openSet[i].coordinate)) ?? Infinity
        if (score < lowestF) {
          lowestF = score
          currentIdx = i
        }
      }
      
      const current = openSet[currentIdx]
      if (current.coordinate.row === endCoord.row && current.coordinate.col === endCoord.col) {
        return this.reconstructPath(cameFrom, current)
      }

      openSet.splice(currentIdx, 1)
      
      const neighbors = this.grid.getNeighbors(current.coordinate, { includeDiagonals: options?.includeDiagonals })
      for (const neighbor of neighbors) {
        if (!isWalkable(neighbor)) continue

        const tentativeGScore = (gScore.get(this.coordToKey(current.coordinate)) ?? Infinity) + getCost(current, neighbor)
        
        const neighborKey = this.coordToKey(neighbor.coordinate)
        if (tentativeGScore < (gScore.get(neighborKey) ?? Infinity)) {
          cameFrom.set(neighborKey, current)
          gScore.set(neighborKey, tentativeGScore)
          fScore.set(neighborKey, tentativeGScore + this.heuristic(neighbor.coordinate, endCoord))
          
          if (!openSet.some(c => this.coordToKey(c.coordinate) === neighborKey)) {
            openSet.push(neighbor)
          }
        }
      }
    }

    return null
  }

  /**
   * Finds the shortest path using Breadth-First Search (BFS).
   * Best for unweighted grids where all moves have equal cost.
   */
  findPathBFS(
    start: Coord | AbxCell<Coord, State, CellOperations>,
    end: Coord | AbxCell<Coord, State, CellOperations>,
    options?: {
      includeDiagonals?: boolean
      isWalkable?: (cell: AbxCell<Coord, State, CellOperations>) => boolean
    },
  ): AbxCell<Coord, State, CellOperations>[] | null {
    const isWalkable = options?.isWalkable ?? (() => true)
    
    const startObj = start instanceof AbxCell ? start : this.grid.getCell(start)
    const endObj = end instanceof AbxCell ? end : this.grid.getCell(end)
    
    if (!startObj || !endObj || !isWalkable(startObj) || !isWalkable(endObj)) {
      return null
    }

    const endKey = this.coordToKey(endObj.coordinate)
    const queue: AbxCell<Coord, State, CellOperations>[] = [startObj]
    const cameFrom = new Map<string, AbxCell<Coord, State, CellOperations>>()
    const visited = new Set<string>([this.coordToKey(startObj.coordinate)])

    while (queue.length > 0) {
      const current = queue.shift()!
      if (this.coordToKey(current.coordinate) === endKey) {
        return this.reconstructPath(cameFrom, current)
      }

      const neighbors = this.grid.getNeighbors(current.coordinate, { includeDiagonals: options?.includeDiagonals })
      for (const neighbor of neighbors) {
        const key = this.coordToKey(neighbor.coordinate)
        if (!visited.has(key) && isWalkable(neighbor)) {
          visited.add(key)
          cameFrom.set(key, current)
          queue.push(neighbor)
        }
      }
    }

    return null
  }

  private heuristic(a: AbxCoord, b: AbxCoord): number {
    return Math.abs(a.row - b.row) + Math.abs(a.col - b.col)
  }

  private coordToKey(coord: AbxCoord): string {
    return `${coord.row}:${coord.col}`
  }

  private reconstructPath(
    cameFrom: Map<string, AbxCell<Coord, State, CellOperations>>,
    current: AbxCell<Coord, State, CellOperations>
  ): AbxCell<Coord, State, CellOperations>[] {
    const path = [current]
    let currKey = this.coordToKey(current.coordinate)
    while (cameFrom.has(currKey)) {
      current = cameFrom.get(currKey)!
      path.unshift(current)
      currKey = this.coordToKey(current.coordinate)
    }
    return path
  }
}
