import { describe, expect, it } from "vitest";
import { type QName, qNameKey, sameQName } from "../src/xml/qname.js";

const sameQnameTestCases: [QName, QName, boolean][] = [
  [{ namespaceUri: "a", localName: "b" }, { namespaceUri: "a", localName: "b" }, true],
  [{ namespaceUri: null, localName: "b" }, { namespaceUri: "", localName: "b" }, false],
  [{ namespaceUri: "a", localName: "b" }, { namespaceUri: "b", localName: "b" }, false],
  [{ namespaceUri: "a", localName: "b" }, { namespaceUri: null, localName: "b" }, false]
];


describe("Qname", () => {
  it("gets expected qNameKey (w/ ns)", () => {
    // GIVEN
    const qname: QName = {
      namespaceUri: "some-ns",
      localName: "some-name"
    }

    // WHEN
    const key = qNameKey(qname);

    // THEN
    expect(key).toBe('{some-ns}some-name');
  });

  it("gets expected qNameKey (w/o ns)", () => {
    // GIVEN
    const qname: QName = {
      namespaceUri: null,
      localName: "some-name"
    }

    // WHEN
    const key = qNameKey(qname);

    // THEN
    expect(key).toBe('{}some-name');
  });

  it.each(sameQnameTestCases)(
    `sameQName(%o, %o) -> %s`,
    (qNameA: QName, qNameB, expected: boolean) => expect(sameQName(qNameA, qNameB)).toBe(expected)
  );
});
