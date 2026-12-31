# React + TypeScript + Vite

original repository https://github.com/WebDevSimplified/react-habit-tracker/tree/main
original youtbe video https://www.youtube.com/watch?v=9aTRnV6g0eQ

## Sign-in and cross-device sync

Guests keep everything in **localStorage**. Signed-in users also sync habits, stories, badges and media through **AWS Amplify Gen 2**: Cognito handles sign-in, and AppSync stores each item in DynamoDB. There is no API server in this repo.

Create an account with **email**, **nickname** and **password**, then enter the code sent by email. You stay signed in on that browser for **30 days**.

Changes sync automatically while signed in. Each item syncs on its own, so an item deleted on one device also disappears from the others.

Click your nickname to open **Settings** (change your nickname, see your email) or to log out. **Log out** keeps the data in this browser. **Log out & clear browser** also wipes it.

### Run locally

```bash
npm install
npm run sandbox   # terminal 1: deploys your own AWS backend, writes amplify_outputs.json
npm run dev       # terminal 2
```

`npm run sandbox` needs AWS credentials and creates real resources. Without it, the app still runs for guests, with sign-in off. Run `npm test` for the sync merge tests.

### Production

See [`deploy/AMPLIFY.md`](deploy/AMPLIFY.md).

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is enabled on this template. See [this documentation](https://react.dev/learn/react-compiler) for more information.

Note: This will impact Vite dev & build performances.

## Expanding the ESLint configuration

If you are developing a production application, we recommend updating the configuration to enable type-aware lint rules:


