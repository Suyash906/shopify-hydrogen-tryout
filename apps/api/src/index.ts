/**
 * Entry point: starts the mock API server.
 * Port comes from the `PORT` env var and defaults to 4000.
 */
import { createApp } from './app';

const port = Number(process.env.PORT ?? 4000);

createApp().listen(port, () => {
  console.log(`Mock API listening on http://localhost:${port}`);
});
