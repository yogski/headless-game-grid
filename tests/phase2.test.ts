import { describe, it, expect, beforeEach } from 'vitest'
import { AbxGame } from '../src/abstractions/Game'
import { AbxPlayer } from '../src/abstractions/Player'
import { AbxGrid } from '../src/abstractions/Grid'
import { AbxCell } from '../src/abstractions/Cell'
import { AbxAction } from '../src/abstractions/Action'
import { AbxPathfinder } from '../src/utils/pathfinding'

describe('Phase 2: Game Logic Utilities', () => {
    let game: AbxGame<{ row: number; col: number }, any, AbxPlayer<any>, 'idle' | 'running' | 'ended', any>
    const player1 = new AbxPlayer({ id: 'p1', name: 'Player 1', symbol: '1' })
    const player2 = new AbxPlayer({ id: 'p2', name: 'Player 2', symbol: '2' })

    beforeEach(() => {
        game = new AbxGame<{ row: number; col: number }, any, AbxPlayer<any>, 'idle' | 'running' | 'ended', any>({
            grid: new AbxGrid({ 
                width: 5, 
                height: 5,
                cellFactory: (row, col) => new AbxCell({
                    coordinate: { row, col },
                    initialState: {}
                })
            }),
            players: [player1, player2],
            initialState: 'idle'
        })
    })

    describe('Validation Layer', () => {
        it('should validate state transitions', () => {
            game.setStateValidator((from, to) => {
                if (from === 'idle' && to === 'ended') return { isValid: false, message: 'Cannot skip running' }
                return { isValid: true }
            })

            expect(() => game.setState('ended')).toThrow('Cannot skip running')
            game.setState('running')
            expect(game.state).toBe('running')
        })

        it('should validate actions', () => {
            const moveAction = new AbxAction({
                id: '1',
                name: 'move',
                player: player1,
                payload: {},
                execute: () => 'moved'
            })

            game.registerActionValidator('move', (g, action) => {
                if (g.state !== 'running') return { isValid: false, message: 'Game not running' }
                return { isValid: true }
            })

            expect(() => game.makeAction(moveAction)).toThrow('Game not running')
            
            game.setState('running')
            const result = game.makeAction(moveAction)
            expect(result).toBe('moved')
        })
    })

    describe('Pathfinding Utilities', () => {
        it('should find a simple path', () => {
            const pathfinder = new AbxPathfinder(game.grid)
            const start = { row: 0, col: 0 }
            const end = { row: 0, col: 2 }
            
            const path = pathfinder.findPath(start as any, end as any)
            expect(path).not.toBeNull()
            expect(path?.length).toBe(3) // 0,0 -> 0,1 -> 0,2
        })

        it('should respect walkability', () => {
            const pathfinder = new AbxPathfinder(game.grid)
            const start = { row: 0, col: 0 }
            const end = { row: 0, col: 2 }
            
            // Block 0,1
            const path = pathfinder.findPath(start, end, {
                isWalkable: (cell) => !(cell.coordinate.row === 0 && cell.coordinate.col === 1)
            })

            expect(path).not.toBeNull()
            // Should go around: (0,0) -> (1,0) -> (1,1) -> (1,2) -> (0,2) or similar
            expect(path?.length).toBeGreaterThan(3)
        })

        it('should find path using BFS', () => {
            const pathfinder = new AbxPathfinder(game.grid)
            const start = { row: 0, col: 0 }
            const end = { row: 2, col: 2 }
            
            const path = pathfinder.findPathBFS(start, end)
            expect(path).not.toBeNull()
            expect(path?.length).toBe(5) // (0,0)(0,1)(1,1)(1,2)(2,2) or similar manhattan
        })
    })
})
