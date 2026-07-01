export type CellNavigationCoord = { row: number; col: number }

export function getNextCell<T>(
  cells: readonly CellNavigationCoord[],
  currentCell: CellNavigationCoord,
  typedLetter: string,
  readCell: (cell: CellNavigationCoord) => T,
): CellNavigationCoord | null {
  const idx = cells.findIndex((cell) => cell.row === currentCell.row && cell.col === currentCell.col)
  if (idx === -1 || idx === cells.length - 1) return null

  const nextCell = cells[idx + 1]
  const nextValue = readCell(nextCell)

  if (nextValue === '' || nextValue === typedLetter) return nextCell

  for (let i = idx + 2; i < cells.length; i += 1) {
    const cell = cells[i]
    if (readCell(cell) === '') return cell
  }

  return null
}

export function getPrevCell(
  cells: readonly CellNavigationCoord[],
  currentCell: CellNavigationCoord,
): CellNavigationCoord | null {
  const idx = cells.findIndex((cell) => cell.row === currentCell.row && cell.col === currentCell.col)
  if (idx <= 0) return null
  return cells[idx - 1]
}
