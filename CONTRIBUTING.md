# Contributing to Headless Game Grid

First off, thank you for considering contributing to Headless Game Grid! It's people like you that make specialized tools better for everyone.

## Development Setup

1. **Clone the repository**:
   ```bash
   git clone https://github.com/yogski/headless-game-grid.git
   cd headless-game-grid
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Run tests**:
   ```bash
   npm test
   ```

4. **Build the project**:
   ```bash
   npm run build
   ```

## Project Structure

- `src/abstractions/`: Core game logic (Grid, Cell, Game, Action, etc.). Zero dependencies.
- `src/components/`: React-based UI components and renderers.
- `src/hooks/`: React hooks for easy integration between abstractions and components.
- `src/utils/`: Generic utilities (hashing, grid encoding, navigation).

## Guidelines

- **Zero dependencies for abstractions**: The `abstractions` and `utils` layers must remain free of external runtime dependencies to ensure maximum portability.
- **TypeScript**: Use strict TypeScript. Define clear interfaces for states and operations.
- **Documentation**: Add TSDoc comments for all public APIs.
- **Tests**: Add unit tests for every new feature or bug fix. We use [Vitest](https://vitest.dev/).

## How to contribute

1. Fork the repo and create your branch from `main`.
2. If you've added code that should be tested, add tests!
3. If you've changed APIs, update the documentation.
4. Ensure the test suite passes.
5. Make sure your code lints.
6. Open a Pull Request.

## License

By contributing, you agree that your contributions will be licensed under its MIT License.
