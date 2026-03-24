export type QName = {
  namespaceUri: string | null;
  localName: string;
};

export function qNameKey(name: QName): string {
  return `{${name.namespaceUri ?? ""}}${name.localName}`;
}

export function sameQName(a: QName, b: QName): boolean {
  return a.namespaceUri === b.namespaceUri && a.localName === b.localName;
}
