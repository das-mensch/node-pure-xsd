import { describe, expect, it } from "vitest";
import { parseXml } from "../src/index.js";

describe("parseXml", () => {
  it("parses a simple XML document", () => {
    // GIVEN
    const xmlContent = `
      <person>
        <name>John</name>
        <age>42</age>
      </person>
    `;

    // WHEN
    const doc = parseXml(xmlContent);
    const nameElement = doc.root.children.find(
      (child) => child.kind === "element" && child.name.localName === "name"
    );
    const ageElement = doc.root.children.find(
      (child) => child.kind === "element" && child.name.localName === "age"
    );

    // THEN
    expect(doc.root.name.namespaceUri).toBe('');
    expect(doc.root.name.localName).toBe("person");
    expect(doc.root.children).toHaveLength(5);
    expect(nameElement).toBeDefined();
    expect(ageElement).toBeDefined();
  });

  it("parses namespaces", () => {
    // GIVEN
    const xmlContent = `
      <xs:schema xmlns:xs="http://www.w3.org/2001/XMLSchema">
        <xs:element name="person" type="xs:string"/>
      </xs:schema>
    `;

    // WHEN
    const doc = parseXml(xmlContent);

    // THEN
    expect(doc.root.name.namespaceUri).toBe("http://www.w3.org/2001/XMLSchema");
    expect(doc.root.name.localName).toBe("schema");
  });

  it("disallows double root", () => {
    // GIVEN
    const xmlContent = `
      <root1 />
      <root2 />
    `;

    // WHEN
     const parseFn = () => parseXml(xmlContent);

    // THEN
    expect(parseFn).toThrow('XML document must have exactly one root element.');
  });

  it("disallows text outside root", () => {
    // GIVEN
    const xmlContent = `
      <root />
      textoutsideroot
    `;

    // WHEN
     const parseFn = () => parseXml(xmlContent);

    // THEN
    expect(parseFn).toThrow('Text outside the root element is not supported.');
  });
});
