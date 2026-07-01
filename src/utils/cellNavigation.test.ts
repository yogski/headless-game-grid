import { describe, expect, it } from 'vitest'
import { getNextCell, getPrevCell } from './cellNavigation'

describe('cellNavigation', () => {
  it('moves to the next empty cell and skips filled ones', () => {
    const cells = [
      { row: 0, col: 0 },
      { row: 0, col: 1 },
      { row: 0, col: 2 },
    ]

    const grid = [['A', 'B', '']]

    expect(getNextCell(cells, cells[0], 'A', (cell) => grid[cell.row][cell.col])).toEqual(cells[2])
    expect(getNextCell(cells, cells[1], 'B', (cell) => grid[cell.row][cell.col])).toEqual(cells[2])
  })

  it('moves backward within a path', () => {
    const cells = [
      { row: 0, col: 0 },
      { row: 0, col: 1 },
      { row: 0, col: 2 },
    ]

    expect(getPrevCell(cells, cells[2])).toEqual(cells[1])
    expect(getPrevCell(cells, cells[0])).toBeNull()
  })
})
