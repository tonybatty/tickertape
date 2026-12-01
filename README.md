# Tickertape

Tickertape is an open-source kit that lets a web page print to a thermal receipt printer. It prints from the browser to a printer instead of a screen.

## Apps

Two apps are built on top of the kit:

- **Short stories:** prints a short story at the press of a button, sized to 1, 3, or 5 minutes of reading.
- **Morning Paper:** prints a small paper to use every morning: weather, news, your to-dos, a sudoku and a short story. Its Halloween edition is the Daily Haunt. You don't need a printer to try everything.

## Install

You need Node 22 and [pnpm](https://pnpm.io).

```sh
git clone https://github.com/tonybatty/tickertape
cd tickertape
pnpm install
```

## Run the tests

```sh
pnpm test
```

This one command runs every test in the workspace. The same command runs on every push.

## Licence

Released under the [MIT Licence](LICENSE). Third-party credits are in [NOTICE](NOTICE).
