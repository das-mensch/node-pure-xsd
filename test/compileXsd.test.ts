import { describe, expect, it } from "vitest";
import { compileXsd } from "../src/index.js";

describe('compileXsd', () => {
  it('simple successfull enumeration test', () => {
    // GIVEN
    const schema = compileXsd(`
      <xs:schema xmlns:xs="http://www.w3.org/2001/XMLSchema">
        <xs:simpleType name="AgeType">
          <xs:restriction base="xs:integer">
            <xs:enumeration value="37" />
            <xs:enumeration value="38" />
            <xs:enumeration value="39" />
          </xs:restriction>
        </xs:simpleType>

        <xs:element name="age" type="AgeType"/>
      </xs:schema>
    `);

    // WHEN
    const result = schema.validate(`
      <age>37</age>
    `);

    // THEN
    expect(result.errors).toEqual([]);
    expect(result.valid).toBe(true);
  });

  it.each`
    xmlValue                | expectedValid | expectedCode
    ${'Refrigerator'}       | ${true}       | ${null}
    ${'refrigerator'}       | ${false}      | ${'enum_mismatch'}
    ${'   Refrigerator   '} | ${false}      | ${'enum_mismatch'}
    ${'Potato'}             | ${false}      | ${'enum_mismatch'}
  `(
    `should handle xs:string-xs:enumeration with value $xmlValue correct. Expected valid: $expectedValid`,
    ({ xmlValue, expectedValid, expectedCode}) => {
      // GIVEN
      const schema = compileXsd(`
        <xs:schema xmlns:xs="http://www.w3.org/2001/XMLSchema">
          <xs:simpleType name="ProductType">
            <xs:restriction base="xs:string">
              <xs:enumeration value="Refrigerator" />
              <xs:enumeration value="Computer" />
              <xs:enumeration value="Table" />
            </xs:restriction>
          </xs:simpleType>

          <xs:element name="productType" type="ProductType"/>
        </xs:schema>
      `);

      // WHEN
      const result = schema.validate(`
        <productType>${xmlValue}</productType>
      `);

      // THEN
      if (expectedValid === true) {
        expect(result.errors).toEqual([]);
        expect(result.valid).toBe(true);
        return;
      }
      expect(result.errors.some((error) => error.code === expectedCode)).toBe(true);
      expect(result.valid).toBe(false);
    }
  );

  it.each`
    pattern                   | xmlValue       | expectedValid | expectedCode
    ${'[a-fA-F0-9]{8}'}       | ${'abcdEF01'}  | ${true}       | ${null}
    ${'[a-z]+'}               | ${'string1'}   | ${false}      | ${'pattern_mismatch'}
    ${'[a-c]{2}-[a-c]{2}'}    | ${'ac-ab'}     | ${true}       | ${null}
    ${'[a-c]{2}-[a-c]{2}'}    | ${'a-ab'}      | ${false}      | ${'pattern_mismatch'}
    ${'[a-c]{2}-[a-c]{2}'}    | ${'  ac-ab  '} | ${false}      | ${'pattern_mismatch'}
  `(
    `should handle a xs:string-xs:pattern with pattern $pattern and value $xmlValue correct. Expected valid: $expectedValid`,
    ({ pattern, xmlValue, expectedValid, expectedCode}) => {
      // GIVEN
      const schema = compileXsd(`
        <xs:schema xmlns:xs="http://www.w3.org/2001/XMLSchema">
          <xs:simpleType name="PatternType">
            <xs:restriction base="xs:string">
              <xs:pattern value="${pattern}" />
            </xs:restriction>
          </xs:simpleType>

          <xs:element name="someString" type="PatternType"/>
        </xs:schema>
      `);

      // WHEN
      const result = schema.validate(`
        <someString>${xmlValue}</someString>
      `);

      // THEN
      if (expectedValid === true) {
        expect(result.errors).toEqual([]);
        expect(result.valid).toBe(true);
        return;
      }
      expect(result.errors.some((error) => error.code === expectedCode)).toBe(true);
      expect(result.valid).toBe(false);
    }
  );

  it.each`
    xmlValue | expectedValid | expectedCode
    ${'ab'}  | ${true}       | ${null}
    ${'axb'} | ${true}       | ${null}
    ${'a1b'} | ${true}       | ${null}
    ${'a'}   | ${false}      | ${'pattern_mismatch'}
    ${'b'}   | ${false}      | ${'pattern_mismatch'}
    ${'ba'}  | ${false}      | ${'pattern_mismatch'}
  `(
    `should validate multiple pattern with AND for $xmlValue with expectedValid: $expectedValid`,
    ({ xmlValue, expectedValid, expectedCode}) => {
      // GIVEN
      const schema = compileXsd(`
        <xs:schema xmlns:xs="http://www.w3.org/2001/XMLSchema">
          <xs:simpleType name="PatternType">
            <xs:restriction base="xs:string">
              <xs:pattern value="a.*" />
              <xs:pattern value=".*b" />
            </xs:restriction>
          </xs:simpleType>

          <xs:element name="someString" type="PatternType"/>
        </xs:schema>
      `);

      // WHEN
      const result = schema.validate(`
        <someString>${xmlValue}</someString>
      `);

      // THEN
      if (expectedValid === true) {
        expect(result.errors).toEqual([]);
        expect(result.valid).toBe(true);
        return;
      }
      expect(result.errors.some((error) => error.code === expectedCode)).toBe(true);
      expect(result.valid).toBe(false);
    }
  );

  it.each`
    xmlValue     | expectedValid | expectedCode
    ${'0'}       | ${true}       | ${null}
    ${'00'}      | ${true}       | ${null}
    ${' 0 '}     | ${true}       | ${null}
    ${'1'}       | ${true}       | ${null}
    ${'2'}       | ${false}      | ${'enum_mismatch'}
    ${'potato'}  | ${false}      | ${'invalid_integer'}
  `(
    `should handle a xs:integer-xs:enumeration with value $xmlValue correct. Expected valid: $expectedValid`,
    ({ xmlValue, expectedValid, expectedCode}) => {
      // GIVEN
      const schema = compileXsd(`
        <xs:schema xmlns:xs="http://www.w3.org/2001/XMLSchema">
          <xs:simpleType name="IntegerEnumType">
            <xs:restriction base="xs:integer">
              <xs:enumeration value="0" />
              <xs:enumeration value="1" />
            </xs:restriction>
          </xs:simpleType>

          <xs:element name="someEnum" type="IntegerEnumType"/>
        </xs:schema>
      `);

      // WHEN
      const result = schema.validate(`
        <someEnum>${xmlValue}</someEnum>
      `);

      // THEN
      if (expectedValid === true) {
        expect(result.errors).toEqual([]);
        expect(result.valid).toBe(true);
        return;
      }
      expect(result.errors.some((error) => error.code === expectedCode)).toBe(true);
      expect(result.valid).toBe(false);
    }
  );

  it('validates a simple sequence with simple attribute successfully', () => {
    // GIVEN
    const schema = compileXsd(`
      <xs:schema xmlns:xs="http://www.w3.org/2001/XMLSchema">
        <xs:element name="person">
          <xs:complexType>
            <xs:sequence>
              <xs:element name="name" type="xs:string"/>
              <xs:element name="age" type="xs:integer"/>
            </xs:sequence>
            <xs:attribute name="id" type="xs:integer" use="required" />
          </xs:complexType>
        </xs:element>
      </xs:schema>
    `);

    // WHEN
    const result = schema.validate(`
      <person id="1">
        <name>John</name>
        <age>42</age>
      </person>
    `);

    // THEN
    expect(result.errors).toEqual([]);
    expect(result.valid).toBe(true);
  });

  it('validates a simple sequence with simple attribute successfully', () => {
    // GIVEN
    const schema = compileXsd(`
      <xs:schema xmlns:xs="http://www.w3.org/2001/XMLSchema">
        <xs:element name="person">
          <xs:complexType>
            <xs:sequence>
              <xs:element name="name" type="xs:string"/>
              <xs:element name="age" type="xs:integer"/>
            </xs:sequence>
            <xs:attribute name="id" type="xs:integer" use="required" />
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
    expect(result.errors.some((error) => error.code === 'missing_attribute')).toBe(true);
    expect(result.valid).toBe(false);
  });

  it('validates a simple sequence with a bit more complex attribute definition successfully', () => {
    // GIVEN
    const schema = compileXsd(`
      <xs:schema xmlns:xs="http://www.w3.org/2001/XMLSchema">
        <xs:element name="person">
          <xs:complexType>
            <xs:sequence>
              <xs:element name="name" type="xs:string"/>
              <xs:element name="age" type="xs:integer"/>
            </xs:sequence>
            <xs:attribute name="id" use="required">
              <xs:simpleType name="ItemType">
                <xs:restriction base="xs:integer"/>
              </xs:simpleType>
            </xs:attribute>
          </xs:complexType>
        </xs:element>
      </xs:schema>
    `);

    // WHEN
    const result = schema.validate(`
      <person id="1">
        <name>John</name>
        <age>42</age>
      </person>
    `);

    // THEN
    expect(result.errors).toEqual([]);
    expect(result.valid).toBe(true);
  });

  it('validates a simple sequence with a bit more complex attribute definition where required attr is missing', () => {
    // GIVEN
    const schema = compileXsd(`
      <xs:schema xmlns:xs="http://www.w3.org/2001/XMLSchema">
        <xs:element name="person">
          <xs:complexType>
            <xs:sequence>
              <xs:element name="name" type="xs:string"/>
              <xs:element name="age" type="xs:integer"/>
            </xs:sequence>
            <xs:attribute name="id" use="required">
              <xs:simpleType name="ItemType">
                <xs:restriction base="xs:integer"/>
              </xs:simpleType>
            </xs:attribute>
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
    expect(result.errors.some((error) => error.code === 'missing_attribute')).toBe(true);
    expect(result.valid).toBe(false);
  });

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

  it('validates a simple sequence successfully', () => {
    // GIVEN
    const schema = compileXsd(`
      <xs:schema xmlns:xs="http://www.w3.org/2001/XMLSchema">
        <xs:simpleType name="AgeType">
          <xs:restriction base="xs:integer"/>
        </xs:simpleType>

        <xs:complexType name="PersonType">
          <xs:sequence>
            <xs:element name="name" type="xs:string"/>
            <xs:element name="age" type="AgeType"/>
          </xs:sequence>
        </xs:complexType>

        <xs:element name="person" type="PersonType"/>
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
    expect(result.errors).toEqual([]);
    expect(result.valid).toBe(true);
  });

  it.each`
    minOccurs | maxOccurs      | xml                                                          | expectedValid | expectedCode
    ${1}      | ${'unbounded'} | ${'<list><item>1</item></list>'}                             | ${true}       | ${null}
    ${1}      | ${'unbounded'} | ${'<list></list>'}                                           | ${false}      | ${'missing_element'}
    ${0}      | ${'unbounded'} | ${'<list></list>'}                                           | ${true}       | ${null}
    ${1}      | ${2}           | ${'<list><item>1</item><item>2</item><item>3</item></list>'} | ${false}      | ${'unexpected_element'}
  `
  ('minOccurs $minOccurs maxOccurs $maxOccurs with xml $xml is expectedValid: $expectedValid [errorCode: $expectedCode]',
    ({ minOccurs, maxOccurs, xml, expectedValid, expectedCode }) => {
      // GIVEN
      const schema = compileXsd(`
        <xs:schema xmlns:xs="http://www.w3.org/2001/XMLSchema">
          <xs:simpleType name="ItemType">
            <xs:restriction base="xs:integer"/>
          </xs:simpleType>

          <xs:complexType name="ListType">
            <xs:sequence>
              <xs:element name="item" type="ItemType" minOccurs="${minOccurs}" maxOccurs="${maxOccurs}" />
            </xs:sequence>
          </xs:complexType>

          <xs:element name="list" type="ListType"/>
        </xs:schema>
      `);
      const expValid: boolean = JSON.parse(expectedValid);

      // WHEN
      const result = schema.validate(xml);

      // THEN
      if (expValid === true) {
        expect(result.errors).toEqual([]);
      } else {
        expect(result.errors).toContainEqual(
          expect.objectContaining({ code: expectedCode })
        );
      }
      expect(result.valid).toBe(expValid);
    }
  );

  it.each`
    minOccurs      | maxOccurs      | expectThrow   | expectedMessage
    ${1}           | ${'unbounded'} | ${false}      | ${null}
    ${'unbounded'} | ${'unbounded'} | ${true}       | ${`minOccurs cannot be 'unbounded'.`}
    ${-1}          | ${'unbounded'} | ${true}       | ${`Invalid occurrence value: -1`}
    ${1}           | ${'potato'}    | ${true}       | ${`Invalid occurrence value: potato`}
  `
  ('should handle minOccurs and maxOccurs correct: minOccurs $minOccurs maxOccurs $maxOccurs => expectThrow: $expectThrow [expectedMessage: $expectedMessage]',
    ({ minOccurs, maxOccurs, expectThrow, expectedMessage }) => {
      // GIVEN
      const xsd = `
        <xs:schema xmlns:xs="http://www.w3.org/2001/XMLSchema">
          <xs:simpleType name="ItemType">
            <xs:restriction base="xs:integer"/>
          </xs:simpleType>

          <xs:complexType name="ListType">
            <xs:sequence>
              <xs:element name="item" type="ItemType" minOccurs="${minOccurs}" maxOccurs="${maxOccurs}" />
            </xs:sequence>
          </xs:complexType>

          <xs:element name="list" type="ListType"/>
        </xs:schema>
      `;

      // WHEN
      const resultFn = () => compileXsd(xsd);

      // THEN
      if (expectThrow) {
        expect(resultFn).toThrow(expect.objectContaining({ message: expectedMessage }));
        return;
      }
      expect(resultFn).not.toThrow();
    }
  );

  it('throws error on missing name on top level element', () => {
    // GIVEN
    const xsd = `
      <xs:schema xmlns:xs="http://www.w3.org/2001/XMLSchema">
        <xs:element type="xs:string"/>
      </xs:schema>
    `;

    // WHEN
    const throwingFn = () => compileXsd(xsd);

    // THEN
    expect(throwingFn).toThrow(
      expect.objectContaining({
        message: `xs:element is missing required attribute 'name'`
      })
    );
  });

  it('throws error on missing name on top level simpleType', () => {
    // GIVEN
    const xsd = `
      <xs:schema xmlns:xs="http://www.w3.org/2001/XMLSchema">
        <xs:simpleType>
          <xs:restriction base="xs:integer"/>
        </xs:simpleType>
        <xs:element name="item" type="ItemType"/>
      </xs:schema>
    `;

    // WHEN
    const throwingFn = () => compileXsd(xsd);

    // THEN
    expect(throwingFn).toThrow(
      expect.objectContaining({
        message: `xs:simpleType is missing required attribute 'name'`
      })
    );
  });

  it('throws error on missing name on top level complexType', () => {
    // GIVEN
    const xsd = `
      <xs:schema xmlns:xs="http://www.w3.org/2001/XMLSchema">
        <xs:simpleType name="ItemType">
          <xs:restriction base="xs:integer"/>
        </xs:simpleType>

        <xs:complexType>
          <xs:sequence>
            <xs:element name="item" type="ItemType" minOccurs="1" maxOccurs="unbounded" />
          </xs:sequence>
        </xs:complexType>

        <xs:element name="list" type="ListType"/>
      </xs:schema>
    `;

    // WHEN
    const throwingFn = () => compileXsd(xsd);

    // THEN
    expect(throwingFn).toThrow(
      expect.objectContaining({
        message: `xs:complexType is missing required attribute 'name'`
      })
    );
  });

  it('throws error on wrong root element name', () => {
    // GIVEN
    const xsd = `
      <xs:schemah xmlns:xs="http://www.w3.org/2001/XMLSchema">
        <xs:simpleType name="ItemType">
          <xs:restriction base="xs:integer"/>
        </xs:simpleType>

        <xs:complexType name="ListType">
          <xs:sequence>
            <xs:element name="item" type="ItemType" minOccurs="1" maxOccurs="unbounded" />
          </xs:sequence>
        </xs:complexType>

        <xs:element name="list" type="ListType"/>
      </xs:schemah>
    `;

    // WHEN
    const throwingFn = () => compileXsd(xsd);

    // THEN
    expect(throwingFn).toThrow(
      expect.objectContaining({
        message: `Root element must be xs:schema.`
      })
    );
  });

  it('throws error on missing namespace', () => {
    // GIVEN
    const xsd = `
      <xs:schema xmlns:xs="http://www.w3.org/2001/XMLSchema">
        <xs:simpleType name="ItemType">
          <xs:restriction base="mis:sing"/>
        </xs:simpleType>

        <xs:complexType name="ListType">
          <xs:sequence>
            <xs:element name="item" type="ItemType" minOccurs="1" maxOccurs="unbounded" />
          </xs:sequence>
        </xs:complexType>

        <xs:element name="list" type="ListType"/>
      </xs:schema>
    `;

    // WHEN
    const throwingFn = () => compileXsd(xsd);

    // THEN
    expect(throwingFn).toThrow(
      expect.objectContaining({
        message: `Unknown namespace prefix 'mis' in QName 'mis:sing'.`
      })
    );
  });

  it('validates a simple sequence successfully', () => {
    // GIVEN
    const schema = compileXsd(`
      <xs:schema xmlns:xs="http://www.w3.org/2001/XMLSchema">
        <xs:simpleType name="ItemType">
          <xs:restriction base="xs:integer"/>
        </xs:simpleType>

        <xs:complexType name="ListType">
          <xs:sequence>
            <xs:element name="item" type="ItemType" minOccurs="1" maxOccurs="unbounded" />
          </xs:sequence>
        </xs:complexType>

        <xs:element name="list" type="ListType"/>
      </xs:schema>
    `);

    // WHEN
    const result = schema.validate(`
      <list>
        <item>1</item>
      </list>
    `);

    // THEN
    expect(result.errors).toEqual([]);
    expect(result.valid).toBe(true);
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
    expect(result.errors[0]?.code).toBe("invalid_integer");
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
