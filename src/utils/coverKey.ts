// QDN identifiers are scoped to a publisher, even for matching AUDIO and THUMBNAIL resources.
export const coverKey = (name: string, id: string) => JSON.stringify([name, id]);
