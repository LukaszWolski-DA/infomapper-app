// The model a person chose in the chat «Ask the agent» (slice 70), kept in this browser apart from the key: it is no secret, so
// removing the key and signing out leave it. A browser that keeps nothing answers null, and the default model stands.

const nameOf = (person: string) => `infomapper-chat-model:${person}`;

export function rememberedModel(person: string): string | null {
  try {
    return window.localStorage.getItem(nameOf(person));
  } catch {
    return null;
  }
}

export function rememberModel(person: string, model: string): void {
  try {
    window.localStorage.setItem(nameOf(person), model);
  } catch {
    // a browser that keeps nothing: chosen for this window only
  }
}
