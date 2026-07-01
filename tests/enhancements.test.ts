import { describe, it, expect } from 'vitest'
import { AbxCell, AbxGrid, AbxPlayer, AbxGame, AbxAction, createActionId } from '../src/abstractions'

describe('Abstractions Enhancements', () => {
  describe('AbxGrid Query Helpers', () => {
    it('should find neighbors correctly', () => {
      const grid = new AbxGrid({
        width: 3,
        height: 3,
        cellFactory: (row, col) => new AbxCell({ coordinate: { row, col }, initialState: 0 }),
      })

      const center = grid.getCell({ row: 1, col: 1 })!
      const neighbors = grid.getNeighbors(center.coordinate)
      expect(neighbors).toHaveLength(4) // Orthogonal
      
      const diagNeighbors = grid.getNeighbors(center.coordinate, { includeDiagonals: true })
      expect(diagNeighbors).toHaveLength(8)
    })

    it('should find cells matching a predicate', () => {
      const grid = new AbxGrid({
        width: 3,
        height: 3,
        cellFactory: (row, col) => new AbxCell({ coordinate: { row, col }, initialState: (row + col) % 2 }),
      })

      const ones = grid.findCells(cell => cell.state === 1)
      expect(ones).toHaveLength(4) // (0,1), (1,0), (1,2), (2,1)
    })
  })

  describe('Serialization', () => {
    it('should serialize and deserialize grid state', () => {
      const grid = new AbxGrid({
        width: 3,
        height: 3,
        cellFactory: (row, col) => new AbxCell({ coordinate: { row, col }, initialState: 0 }),
      })

      grid.setCellState({ row: 0, col: 0 }, 1)
      const json = JSON.parse(JSON.stringify(grid))
      
      const newGrid = new AbxGrid({
        width: 3,
        height: 3,
        cellFactory: (row, col) => new AbxCell({ coordinate: { row, col }, initialState: 0 }),
      })
      
      newGrid.fromJSON(json)
      expect(newGrid.getCellState({ row: 0, col: 0 })).toBe(1)
      expect(newGrid.history).toHaveLength(2)
    })

    it('should serialize and deserialize game state', () => {
      const grid = new AbxGrid({
        width: 3,
        height: 3,
        cellFactory: (row, col) => new AbxCell({ coordinate: { row, col }, initialState: 0 }),
      })
      const p1 = new AbxPlayer({ id: 'p1', name: 'P1', symbol: 'X' })
      const p2 = new AbxPlayer({ id: 'p2', name: 'P2', symbol: 'O' })
      const game = new AbxGame({ grid, players: [p1, p2], initialState: 'playing' })

      const action = new AbxAction<typeof game, {}, typeof p1, void>({
        id: createActionId(),
        name: 'test',
        player: p1,
        payload: {},
        execute: (g: typeof game) => { g.grid.setCellState({ row: 0, col: 0 }, 1) }
      })
      
      game.makeAction(action)
      expect(game.turnCounter).toBe(1)
      expect(game.currentPlayer.id).toBe('p2')

      const json = JSON.parse(JSON.stringify(game))
      
      const newGame = new AbxGame({ 
        grid: new AbxGrid({ width: 3, height: 3, cellFactory: (r, c) => new AbxCell({ coordinate: { r, c } as any, initialState: 0 }) }), 
        players: [p1, p2], 
        initialState: 'idle' 
      })
      
      newGame.fromJSON(json)
      expect(newGame.turnCounter).toBe(1)
      expect(newGame.state).toBe('playing')
      expect(newGame.currentPlayer.id).toBe('p2')
      expect(newGame.grid.getCellState({ row: 0, col: 0 } as any)).toBe(1)
    })
  })
})
