import type { Plugin } from 'vite';

/** Keep in step with `STALLED_IMAGE_SRC` in `packages/core/src/story-utils.ts`. */
const STALLED_IMAGE_PATH = '/__stalled-image__';

/**
 * Holds `GET /__stalled-image__` open without ever answering it.
 *
 * The stories that show a load state ("Loading — Skeleton", the image grids) point at this
 * path under the test runner (`loadingSrc()` in `story-utils.ts`), so a play that asserts the
 * loading state is asserting something that is true for as long as the story is up, instead of
 * racing a real download. The browser drops the request when the story's frame goes away.
 *
 * One path for every story on purpose: a browser folds identical in-flight image requests of
 * a document into one, so a stories file holds one connection however many pictures wait on it
 * (a host gets six, and the test server needs the rest for its modules).
 *
 * Dev and test servers only — a built Storybook has no server to hold anything, and no
 * person-facing story uses the path.
 */
export function stalledImagePlugin(): Plugin {
  return {
    name: 'stalled-image',
    configureServer(server) {
      server.middlewares.use((req, _res, next) => {
        if (req.url?.split('?')[0] !== STALLED_IMAGE_PATH) return next();
        // Deliberately no response.
      });
    },
  };
}
