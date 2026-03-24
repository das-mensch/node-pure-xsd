import { describe, expect, it } from "vitest";
import { compileXsd } from "../src/index.js";

describe('compileXsd', () => {
  it('validates a simple sequence successfully', () => {
    // GIVEN
    const schema = compileXsd(`
      <xs:schema xmlns:xs="http://www.w3.org/2001/XMLSchema">
        <xs:element name="person">
          <xs:complexType>
            <xs:sequence>
              <xs:element name="name" type="xs:string"/>
              <xs:element name="age" type="xs:integer"/>
            </xs:sequence>
          </xs:complexType>
        </xs:element>
      </xs:schema>
    `);

    // WHEN
    const result = schema.validate(`
      <person>
        <name>John</name>
        <age>42</age>
      </person>
    `);

    // THEN
    expect(result.valid).toBe(true);
    expect(result.errors).toEqual([]);
  });

  it('rejects wrong simple type values', () => {
    // GIVEN
    const schema = compileXsd(`
      <xs:schema xmlns:xs="http://www.w3.org/2001/XMLSchema">
        <xs:element name="person">
          <xs:complexType>
            <xs:sequence>
              <xs:element name="name" type="xs:string"/>
              <xs:element name="age" type="xs:integer"/>
            </xs:sequence>
          </xs:complexType>
        </xs:element>
      </xs:schema>
    `);

    // WHEN
    const result = schema.validate(`
      <person>
        <name>John</name>
        <age>abc</age>
      </person>
    `);

    // THEN
    expect(result.valid).toBe(false);
    expect(result.errors[0]?.code).toBe("invalid_simple_type");
  });

  it('rejects missing required sequence elements', () => {
    // GIVEN
    const schema = compileXsd(`
      <xs:schema xmlns:xs="http://www.w3.org/2001/XMLSchema">
        <xs:element name="person">
          <xs:complexType>
            <xs:sequence>
              <xs:element name="name" type="xs:string"/>
              <xs:element name="age" type="xs:integer"/>
            </xs:sequence>
          </xs:complexType>
        </xs:element>
      </xs:schema>
    `);

    // WHEN
    const result = schema.validate(`
      <person>
        <name>John</name>
      </person>
    `);

    // THEN
    expect(result.valid).toBe(false);
    expect(result.errors.some((error) => error.code === 'missing_element')).toBe(true);
  });

  it('rejects unexpected elements', () => {
    // GIVEN
    const schema = compileXsd(`
      <xs:schema xmlns:xs="http://www.w3.org/2001/XMLSchema">
        <xs:element name="person">
          <xs:complexType>
            <xs:sequence>
              <xs:element name="name" type="xs:string"/>
            </xs:sequence>
          </xs:complexType>
        </xs:element>
      </xs:schema>
    `);

    // WHEN
    const result = schema.validate(`
      <person>
        <name>John</name>
        <age>42</age>
      </person>
    `);

    // THEN
    expect(result.valid).toBe(false);
    expect(result.errors.some((error) => error.code === 'unexpected_element')).toBe(true);
  });

  it.each([
    [`<age>42</age>`, true],
    [`<age>nope</age>`, false]
  ])(`%s is %s`, (xmlContent: string, expectedResult) => {
    // GIVEN
    const schema = compileXsd(`
      <xs:schema xmlns:xs="http://www.w3.org/2001/XMLSchema">
        <xs:element name="age" type="xs:integer"/>
      </xs:schema>
    `);

    // WHEN
    const result = schema.validate(xmlContent);

    // THEN
    expect(result.valid).toBe(expectedResult);
  });
});
