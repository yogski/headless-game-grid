import { useState, useCallback, useMemo, useEffect } from 'react'
import type { AbxGrid, AbxCoord, AbxOperations, AbxCell, AbxGame, AbxPlayer } from '../abstractions'

/**
 * A hook to manage a game instance in a React component.
 * It subscribes to game state changes and triggers re-renders.
 */
export function useGame<
  Coord extends AbxCoord,
  CellState,
  PlayerType extends AbxPlayer<any, any>,
  GameState extends string,
  GameOperations extends AbxOperations = {},
>(game: AbxGame<Coord, CellState, PlayerType, GameState, GameOperations>) {
  const [, setTick] = useState(0)

  useEffect(() => {
    return game.subscribe(() => {
      setTick((tick) => tick + 1)
    })
  }, [game])

  return {
    game,
    state: game.state,
    currentPlayer: game.currentPlayer,
    turnCounter: game.turnCounter,
    grid: game.grid,
  }
}

/**
 * A hook to manage a headless grid instance in a React component.
 * It provides the grid instance and a way to trigger re-renders when the grid state changes.
 * 
 * @param grid - An instance of AbxGrid
 * @returns The grid instance and its current snapshot
 */
export function useGrid<
  Coord extends AbxCoord,
  State,
  CellOperations extends AbxOperations = {},
  GridOperations extends AbxOperations = {},
  SubgridOperations extends AbxOperations = {},
>(grid: AbxGrid<Coord, State, CellOperations, GridOperations, SubgridOperations>) {
  const [, setTick] = useState(0)

  useEffect(() => {
    return grid.subscribe(() => {
      setTick((tick) => tick + 1)
    })
  }, [grid])

  return {
    grid,
    cells: grid.cells,
    history: grid.history,
    canUndo: grid.canUndo,
    canRedo: grid.canRedo,
    undo: useCallback(() => grid.undo(), [grid]),
    redo: useCallback(() => grid.redo(), [grid]),
  }
}

/**
 * A hook to access a specific cell's state and operations.
 */
export function useCell<
  Coord extends AbxCoord,
  State,
  CellOperations extends AbxOperations = {},
>(cell: AbxCell<Coord, State, CellOperations>) {
  return {
    cell,
    state: cell.state,
    coordinate: cell.coordinate,
    operations: cell.operations,
  }
}
