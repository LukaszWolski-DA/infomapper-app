// A text as a streamed answer (slice 41's, shared since slice 61 with the model export): the route makes the file whole,
// then hands it out in pieces, so Vercel's 4.5 MB limit for an answer that is not streamed does not apply. Pure.

/** A streamed answer's piece: Vercel's 4.5 MB response limit does not apply to a streamed response. */
export const EXPORT_CHUNK = 64 * 1024;

/** A text as a stream of UTF-8 pieces of `EXPORT_CHUNK` bytes (the byte order mark of a CSV kept). */
export function textStream(text: string, chunk: number = EXPORT_CHUNK): ReadableStream<Uint8Array> {
  const bytes = new TextEncoder().encode(text);
  let at = 0;
  return new ReadableStream<Uint8Array>({
    pull(controller) {
      if (at >= bytes.length) return controller.close();
      controller.enqueue(bytes.subarray(at, at + chunk));
      at += chunk;
    },
  });
}
