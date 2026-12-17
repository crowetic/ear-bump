import type { Song } from '../types';

type Request = (options: QortalRequestOptions) => Promise<unknown>;
const locator = (song: Song) => ({ name: song.name, identifier: song.id, service: 'AUDIO' });

export async function prepareAudio(song: Song, request: Request = options => qortalRequest(options)) {
  try {
    await request({ ...locator(song), action: 'GET_QDN_RESOURCE_PROPERTIES' });
  } catch {
    // Best effort. Only the active song needs status polling.
  }
}

export type AudioState = { percent: number; failed?: boolean; ready?: boolean };

// The host bridge cannot abort an in-flight message. Ignore late replies and
// always expire the watcher, including when the host never responds.
export function watchAudio(song: Song, update: (value: AudioState) => void, request: Request | undefined = typeof qortalRequest === 'function' ? qortalRequest : undefined) {
  if (!request) {
    update({ percent: 0, failed: true });
    return () => undefined;
  }
  const bridge = request;
  let active = true;
  let polls = 0;
  let percent = 0;
  let timer: ReturnType<typeof setTimeout>;
  const deadline = setTimeout(() => {
    stop();
    update({ percent, failed: true });
  }, 90000);

  function stop() {
    active = false;
    clearTimeout(timer);
    clearTimeout(deadline);
  }

  async function poll() {
    if (polls++ % 10 === 0) void prepareAudio(song, bridge);
    try {
      const result = await bridge({ ...locator(song), action: 'GET_QDN_RESOURCE_STATUS' }) as
        { status?: string; percentLoaded?: number } | null;
      if (!active) return;
      if (result?.status === 'READY') {
        stop();
        update({ ready: true, percent: 100 });
        return;
      }
      if (typeof result?.percentLoaded === 'number' && Number.isFinite(result.percentLoaded)) {
        percent = Math.round(Math.max(0, Math.min(100, result.percentLoaded)));
        update({ percent });
      }
    } catch {
      // Transient bridge errors retry on the same schedule until the deadline.
    }
    if (active) timer = setTimeout(poll, 3000);
  }
  void poll();
  return stop;
}
