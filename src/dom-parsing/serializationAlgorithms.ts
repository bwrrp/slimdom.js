import CDATASection from '../CDATASection';
import Comment from '../Comment';
import Document from '../Document';
import DocumentType from '../DocumentType';
import Element from '../Element';
import Node from '../Node';
import ProcessingInstruction from '../ProcessingInstruction';
import Text from '../Text';
import {
	matchesCharProduction,
	isValidXmlName,
	isValidXmlQName,
	matchesPubidCharProduction,
} from '../dom-parsing/parsingAlgorithms';
import { throwInvalidStateError } from '../util/errorHelpers';
import { HTML_NAMESPACE, XML_NAMESPACE, XMLNS_NAMESPACE } from '../util/namespaceHelpers';
import { NodeType } from '../util/NodeType';
import { NamespacePrefixMap, PrefixIndex } from './NamespacePrefixMap';

const HTML_VOID_ELEMENTS = [
	'area',
	'base',
	'basefont',
	'bgsound',
	'br',
	'col',
	'embed',
	'frame',
	'hr',
	'img',
	'input',
	'keygen',
	'link',
	'menuitem',
	'meta',
	'param',
	'source',
	'track',
	'wbr',
];

// HTML Standard: HTML serialization methods

/**
 * The fragment serializing algorithm steps, given node (an element, a Document, or a
 * DocumentFragment) and require well-formed (a boolean), are:
 *
 * @param node                - The node to serialize
 * @param requireWellFormed   - Determines whether the result needs to be well-formed
 * @param withFictionalParent - Whether to serialize a fictional node whose only child is node,
 *                              instead of node itself
 *
 * @returns A string representing the serialization of node's children
 */
export function serializeFragment(
	node: Node,
	requireWellFormed: boolean,
	withFictionalParent: boolean = false
): string {
	// 1. Let context document be node's node document.
	// 2. If context document is an HTML document, then return the result of HTML fragment
	// serialization algorithm with node, false, and « ».
	// (HTML documents not implemented)

	// 3. If node is a template element, then set node to node's template contents.
	// (template elements not implemented)

	// 4. Let markup be the empty string.
	const markup: string[] = [];

	// 5. For each child of node's children, append the XML serialization of child given require
	// well-formed to markup.
	// (instead of creating the fictional node, its only child is serialized directly)
	const children = withFictionalParent ? [node] : node.childNodes;
	for (const child of children) {
		produceXmlSerialization(child, requireWellFormed, markup);
	}

	// 6. Return markup.
	return markup.join('');
}

// 3.2.1. XML Serialization

/**
 * To produce an XML serialization of a Node node given a boolean require well-formed, run the
 * following steps:
 *
 * @param node              - The node to serialize
 * @param requireWellFormed - Determines whether the result needs to be well-formed
 * @param result            - Array of strings in which to construct the result
 */
export function produceXmlSerialization(
	node: Node,
	requireWellFormed: boolean,
	result: string[]
): void {
	// 1. Let namespace be null.
	// NOTE: namespace tracks the XML serialization algorithm's current default namespace. It is
	// changed when either an Element has a default namespace declaration, or the algorithm
	// generates a default namespace declaration for the Element to match its own namespace. The
	// algorithm assumes no namespace (null) to start.
	// (default namespace tracked in prefix map)

	// 2. Let prefix map be «» (a namespace prefix map).
	const prefixMap = NamespacePrefixMap.new();

	// 3. Add "xml" to prefix map given the XML namespace.
	// (handled above)

	// 4. Let prefix index be 1.
	// NOTE: prefix index is used to generate a new unique prefix when no suitable existing
	// namespace prefix is available to serialize a node's namespace (or the namespace of one of
	// the attributes in node's attribute list). See the generate a prefix algorithm.
	const prefixIndex: PrefixIndex = { value: 1 };

	// 5. Return the result of running the XML serialization algorithm given node, namespace, prefix
	// map, a mutable reference to prefix index, and require well-formed. If an exception occurs
	// during the execution of the algorithm, then catch that exception and throw an
	// "InvalidStateError" DOMException.
	try {
		runXmlSerializationAlgorithm(node, prefixMap, prefixIndex, requireWellFormed, result);
	} catch (error) {
		return throwInvalidStateError((error as Error).message);
	}
}

/**
 * The XML serialization algorithm, given a Node node, a string namespace, a namespace prefix map
 * prefix map, a mutable reference to an integer prefix index, and a boolean require well-formed,
 * must run the following steps:
 *
 * @param node              - The node to serialize
 * @param prefixMap         - The namespace prefix map
 * @param prefixIndex       - A reference to the generated namespace prefix index
 * @param requireWellFormed - Determines whether the result needs to be well-formed
 * @param result            - Array of strings in which to construct the result
 *
 * @returns The serialization of node
 */
function runXmlSerializationAlgorithm(
	node: Node,
	prefixMap: NamespacePrefixMap,
	prefixIndex: PrefixIndex,
	requireWellFormed: boolean,
	result: string[]
): void {
	// 1. If node's interface is:
	switch (node.nodeType) {
		// Element: Run the algorithm for XML serializing an Element node given node, namespace,
		// namespace prefix map, prefix index and require well-formed.
		case NodeType.ELEMENT_NODE:
			serializeElementNode(node, prefixMap, prefixIndex, requireWellFormed, result);
			return;

		// Document: Run the algorithm for XML serializing a Document node given node, namespace,
		// namespace prefix map, prefix index and require well-formed.
		case NodeType.DOCUMENT_NODE:
			serializeDocumentNode(node, prefixMap, prefixIndex, requireWellFormed, result);
			return;

		// Comment: Run the algorithm for XML serializing a Comment node given node and require
		// well-formed.
		case NodeType.COMMENT_NODE:
			serializeCommentNode(node, requireWellFormed, result);
			return;

		// CDATASection: Run the algorithm for XML serializing a CDATASection node given node and
		// require well-formed.
		case NodeType.CDATA_SECTION_NODE:
			serializeCDATASectionNode(node, requireWellFormed, result);
			return;

		// Text: Run the algorithm for XML serializing a Text node given node and require
		// well-formed.
		case NodeType.TEXT_NODE:
			serializeTextNode(node, requireWellFormed, result);
			return;

		// DocumentFragment: Run the algorithm for XML serializing a DocumentFragment node given
		// node, namespace, namespace prefix map, prefix index and require well-formed.
		case NodeType.DOCUMENT_FRAGMENT_NODE:
			serializeDocumentFragmentNode(node, prefixMap, prefixIndex, requireWellFormed, result);
			return;

		// DocumentType: Run the algorithm for XML serializing a DocumentType node given node and
		// require well-formed.
		case NodeType.DOCUMENT_TYPE_NODE:
			serializeDocumentTypeNode(node, requireWellFormed, result);
			return;

		// ProcessingInstruction: Run the algorithm for XML serializing a ProcessingInstruction node
		// given node and require well-formed.
		case NodeType.PROCESSING_INSTRUCTION_NODE:
			serializeProcessingInstructionNode(node, requireWellFormed, result);
			return;

		// Attr: Return the empty string.
		case NodeType.ATTRIBUTE_NODE:
			return;

		// Anything else: Throw a TypeError. Only Nodes and Attrs can be serialized by this
		// algorithm.
		// (not reachable from public API)
		/* istanbul ignore next */
		default:
			throw new TypeError('Only Nodes and Attrs can be serialized by this algorithm.');
	}
}

/**
 * 3.2.1.1 XML serializing an Element node
 *
 * The algorithm for XML serializing an Element node, given an Element node, a string namespace, a
 * namespace prefix map prefix map, a mutable reference to an integer prefix index, and a boolean
 * require well-formed, must run the following steps:
 *
 * @param node              - The node to serialize
 * @param prefixMap         - The namespace prefix map
 * @param prefixIndex       - A reference to the generated namespace prefix index
 * @param requireWellFormed - Determines whether the result needs to be well-formed
 * @param result            - Array of strings in which to construct the result
 */
function serializeElementNode(
	node: Node,
	prefixMap: NamespacePrefixMap,
	prefixIndex: PrefixIndex,
	requireWellFormed: boolean,
	result: string[]
): void {
	const element = node as Element;
	// 1. If require well-formed is true, and node's local name contains the character ":" (U+003A
	// COLON) or does not match the XML Name production, then throw an exception. (The
	// serialization of node would not be well-formed.)
	if (
		requireWellFormed &&
		(element.localName.indexOf(':') >= 0 || !isValidXmlName(element.localName))
	) {
		throw new Error(
			`Can not serialize an element because the localName "${element.localName}" is not allowed.`
		);
	}

	// 2. Let markup be "<" (U+003C LESS-THAN SIGN).
	result.push('<');

	// 3. Let qualified name be the empty string.
	let qualifiedName = '';

	// 4. Let skip end tag be false.
	let skipEndTag = false;

	// 5. Let ignore namespace definition attribute be false.
	// (alternate approach used to determine if declarations should be omitted)

	// 6. Let map be the result of copy a namespace prefix map given prefix map.
	const map = prefixMap.recordNamespaceInformation(element);

	// 7. Let local prefixes map be « » (an ordered map from strings to strings).
	// NOTE: Its keys will be prefixes, and its values will be namespaces. In this map, the null
	// namespace is represented by the empty string.
	// NOTE: This map is local to each element. It is used to ensure there are no conflicting
	// prefixes if a new namespace prefix attribute needs to be generated. It is also used to enable
	// skipping of duplicate prefix definitions when writing an element's attributes: the map allows
	// the algorithm to distinguish between a prefix in the namespace prefix map that might be
	// locally-defined (to the current Element) and one that is not.
	// (local prefixes tracked in prefixMap)

	// 8. Let local default namespace be the result of recording the namespace information for
	// node's attribute list given map and local prefixes map.
	// NOTE: The above step will update map with any found namespace prefix definitions, add the
	// found prefix definitions to local prefixes map and return the value of a default namespace
	// attribute (which can be empty) if one exists. Otherwise it returns null.
	// (default namespace tracked in prefixMap)

	// 9. Let inherited ns be namespace.
	// NOTE: inherited ns will be passed down as the namespace argument when serializing node's
	// children.
	// (inherited namespace tracked in prefixMap)

	// 10. Let ns be node's namespace.
	// (unnecessary alias)

	// 11. If inherited ns is ns, then:
	// 12. Otherwise:
	// (we deviate from the spec in steps 11 and 12, as the spec's approach to choosing prefixes
	// and declarations can produce markup that is not well-formed or that changes the namespace of
	// nodes, see https://github.com/w3c/DOM-Parsing issues #44, #45, #48 and #75. Instead, the
	// namespace prefix map tracks the namespace of each prefix in scope, including the default
	// namespace. Elements in the XML namespace always use the "xml" prefix. Other elements use no
	// prefix if their namespace is the inherited default namespace, their own prefix if it is in
	// scope for their namespace, otherwise the most recently declared prefix (or default
	// namespace) in scope for their namespace, and otherwise their own prefix (or no prefix if
	// they have none), adding a declaration for it.)

	// 12.3. If prefix is "xmlns", then:
	// 12.3.1. If require well-formed is true, then throw an exception. An Element with namespace
	// prefix "xmlns" will not legally round-trip in a conforming XML parser.
	if (element.prefix === 'xmlns' && requireWellFormed) {
		throw new Error(
			'Can not serialize an element with prefix "xmlns" because it will ' +
				'not legally round-trip in a conforming XML parser.'
		);
	}

	// 12.3.2. Set candidate prefix to prefix.
	// (getPreferredPrefix always returns "xmlns" for elements in the XMLNS namespace)
	const prefix = map.getPreferredPrefix(element, prefixIndex);

	// (we deviate from the spec here by also throwing if require well-formed is true and the
	// chosen prefix contains the character ":" (U+003A COLON) or does not match the XML Name
	// production. The spec assumes that names in the DOM are valid XML names, which the DOM no
	// longer guarantees. See https://github.com/whatwg/html/issues/13542)
	if (
		requireWellFormed &&
		prefix !== null &&
		(prefix.indexOf(':') >= 0 || !isValidXmlName(prefix))
	) {
		throw new Error(
			`Can not serialize an element because the prefix "${prefix}" is not allowed.`
		);
	}

	if (prefix !== null) {
		qualifiedName += `${prefix}:`;
	}
	qualifiedName += element.localName;
	result.push(qualifiedName);

	if (map.prefixToNamespace(prefix) !== element.namespaceURI) {
		// We may have redeclared this prefix or default namespace
		map.add(prefix, element.namespaceURI);

		if (prefix === null) {
			result.push(' xmlns="');
		} else {
			result.push(' xmlns:', prefix, '="');
		}
		result.push(serializeAttributeValue(element.namespaceURI, requireWellFormed), '"');
	} else {
		// Make sure attributes don't redeclare the prefix used by this element
		// See https://github.com/w3c/DOM-Parsing/issues/75
		map.markPrefixAsUsed(prefix, element.namespaceURI);
	}

	// 13. Let element registry be the result of looking up a custom element registry given node.
	// 14. If all of the following are true:
	// - ns is the HTML namespace;
	// - node has no attribute whose namespace is null and whose local name is
	//   "customelementregistry";
	// - element registry is not the result of getting the inherited custom element registry given
	//   node; and
	// - element registry is null or its is scoped is true,
	// then append " customelementregistry=""" to markup.
	// (custom elements not implemented)

	// 15. Append to markup the result of the XML serialization of the attributes of node given
	// map, prefix index, local prefixes map, ignore namespace definition attribute, and require
	// well-formed.
	serializeAttributes(element, map, prefixIndex, requireWellFormed, result);

	// 16. If ns is the HTML namespace, and node's children is empty, and node's local name is one
	// of the following: "area", "base", "basefont", "bgsound", "br", "col", "embed", "frame", "hr",
	// "img", "input", "keygen", "link", "menuitem", "meta", "param", "source", "track", "wbr"; then
	// append the following to markup, in the order listed:
	if (
		element.namespaceURI === HTML_NAMESPACE &&
		!element.hasChildNodes() &&
		HTML_VOID_ELEMENTS.indexOf(element.localName) >= 0
	) {
		// 16.1. " " (U+0020 SPACE);
		// 16.2. "/" (U+002F SOLIDUS).
		result.push(' /');

		// and set skip end tag to true.
		skipEndTag = true;
	}

	// 17. If ns is not the HTML namespace, and node's children is empty, then append "/" (U+002F
	// SOLIDUS) to markup and set skip end tag to true.
	if (element.namespaceURI !== HTML_NAMESPACE && !element.hasChildNodes()) {
		result.push('/');
		skipEndTag = true;
	}

	// 18. Append ">" (U+003E GREATER-THAN SIGN) to markup.
	result.push('>');

	// 19. If skip end tag is true, then return markup. node is a leaf node.
	if (skipEndTag) {
		return;
	}

	// 20. If ns is the HTML namespace, and node's local name is "template" (this is a template
	// element), append to markup the result of XML serializing a DocumentFragment node given node's
	// template contents (a DocumentFragment), inherited ns, map, prefix index, and require
	// well-formed.
	// NOTE: This allows template content to round-trip, given the rules for parsing XHTML
	// documents.
	// (template elements not implemented)

	// 21. Otherwise, for each child of node's children:
	for (const child of node.childNodes) {
		// 21.1. Append to markup the result of running the XML serialization algorithm given
		// child, inherited ns, map, prefix index, and require well-formed.
		runXmlSerializationAlgorithm(child, map, prefixIndex, requireWellFormed, result);
	}

	// 22. Append the following to markup, in the order listed:
	// 22.1. "</" (U+003C LESS-THAN SIGN, U+002F SOLIDUS);
	// 22.2. qualified name;
	// 22.3. ">" (U+003E GREATER-THAN SIGN).
	result.push('</', qualifiedName, '>');

	// 23. Return markup.
}

// 3.2.1.1.3 Serializing an Element's attributes

/**
 * The XML serialization of the attributes of an Element element given a namespace prefix map
 * map, a mutable reference to an integer prefix index, an ordered map local prefixes map, a
 * boolean ignore namespace definition attribute, and a boolean require well-formed, is the result
 * of the following algorithm:
 *
 * (local prefixes map and ignore namespace definition attribute are tracked in map, see
 * serializeElementNode)
 *
 * @param element           - The element for which to serialize attributes
 * @param map               - The namespace prefix map
 * @param prefixIndex       - The generated namespace prefix index, by reference
 * @param requireWellFormed - The require well-formed flag
 * @param result            - Array of strings in which to construct the result
 */
function serializeAttributes(
	element: Element,
	map: NamespacePrefixMap,
	prefixIndex: PrefixIndex,
	requireWellFormed: boolean,
	result: string[]
): void {
	// 1. Let result be the empty string.
	// (result constructed in-place in argument)

	// 2. Let localname set be « » (an empty ordered set).
	// NOTE: localname set will contain tuples of unique attribute (namespace, local name) pairs,
	// and is populated as each attr is processed. If require well-formed is true, it is used to
	// enforce the well-formed constraint that an element cannot have two attributes with the same
	// namespace and local name. This can occur when two otherwise identical attributes on the same
	// element differ only by their prefix values. If require well-formed is false, localname set is
	// unnecessary.
	const localNameSet: { namespaceURI: string | null; localName: string }[] = [];

	// 3. For each attr of element's attribute list:
	for (const attr of element.attributes) {
		// 3.1. Let attribute namespace be attr's namespace.
		// (unnecessary alias)

		// 3.5. Let candidate prefix be null.
		// 3.6. If attribute namespace is not null, then:
		// 3.6.1. Let prefix be attr's namespace prefix.
		// 3.6.2. Set candidate prefix to the result of retrieving a preferred prefix string prefix
		// from map given attribute namespace.
		// (we deviate from the spec here in the same way as when serializing the element, see
		// https://github.com/w3c/DOM-Parsing issues #44, #45 and #75. Attributes in the null
		// namespace use no prefix, those in the XML or XMLNS namespace use "xml" or "xmlns" (except
		// for default namespace declarations), other attributes use their own prefix if it is in
		// scope for their namespace, otherwise the most recently declared prefix in scope for their
		// namespace, otherwise their own prefix if it is not declared on the element (step
		// 3.6.4.1), and otherwise a generated prefix that is not already declared on the element
		// (step 3.6.4.2).)
		const candidatePrefix = map.getPreferredPrefix(attr, prefixIndex);

		// 3.6.3. If attribute namespace is the XMLNS namespace, then:
		if (attr.namespaceURI === XMLNS_NAMESPACE) {
			const declaredNamespaceUri = attr.value === '' ? null : attr.value;

			// 3.6.3.2. If require well-formed is true, and attr's value is the XMLNS namespace,
			// then throw an exception. The serialization of this attribute would produce invalid
			// XML because the XMLNS namespace is reserved and cannot be applied as an element's
			// namespace via XML parsing.
			// NOTE: DOM APIs do allow creation of elements in the XMLNS namespace but with strict
			// qualifications.
			// (we deviate from the spec here by performing this step before step 3.6.3.1, as we
			// also skip declarations of the XMLNS namespace there. As a result, a declaration of the
			// XMLNS namespace always throws if require well-formed is true, even if the spec would
			// skip it in step 3.6.3.1)
			if (requireWellFormed && declaredNamespaceUri === XMLNS_NAMESPACE) {
				throw new Error(
					'The serialization of this attribute would produce invalid XML because ' +
						'the XMLNS namespace is reserved and cannot be applied as an ' +
						"element's namespace via XML parsing."
				);
			}

			// 3.6.3.1. If any of the following are true, then continue:
			// - attr's value is the XML namespace;
			// NOTE: The XML namespace cannot be redeclared and survive round-tripping (unless it
			// defines the prefix "xml"). To avoid this problem, this algorithm always prefixes
			// elements in the XML namespace with "xml" and drops any related definitions as seen
			// in the above condition.
			// (we deviate from the spec here by also skipping declarations of the XMLNS namespace,
			// as the "xmlns" prefix is always used for that namespace)
			if (
				declaredNamespaceUri === XML_NAMESPACE ||
				declaredNamespaceUri === XMLNS_NAMESPACE
			) {
				continue;
			}

			const declaredPrefix = attr.prefix === null ? null : attr.localName;
			// 3.6.3.3. If require well-formed is true, and attr's value is the empty string, then
			// throw an exception. Namespace prefix declarations cannot be used to undeclare a
			// namespace (use a default namespace declaration instead).
			// (we deviate from the spec here by only throwing for prefix declarations, the
			// implementations of this in browsers and the spec text suggest that default namespace
			// declarations should be allowed to reset the default namespace to null, see
			// https://github.com/w3c/DOM-Parsing/issues/48)
			if (requireWellFormed && attr.prefix !== null && attr.value === '') {
				throw new Error(
					'Namespace prefix declarations cannot be used to undeclare a namespace. ' +
						'Use a default namespace declaration instead.'
				);
			}

			// (the remaining conditions of step 3.6.3.1, checked after step 3.6.3.3)
			// - prefix is null and ignore namespace definition attribute is true (the Element's
			// default namespace attribute is to be skipped);
			// - prefix is not null and either
			//   - local prefixes map does not contain attr's local name, or
			//   - local prefixes map does contain attr's local name, but local prefixes map[attr's
			//     local name] is not attr's value
			//   and furthermore that attr's local name is found in map given attr's value (the
			//   current namespace prefix definition was exactly defined previously—on an ancestor
			//   element, not element).
			// (we deviate from the spec here by skipping any declaration that does not match the
			// namespaces in scope for the element, or that does not change the namespace inherited
			// from its ancestors. This does not cause an ordering issue as prefixes determined for
			// attributes on the current element will not cause this to change.)
			if (!map.shouldSerializeDeclaration(declaredPrefix, declaredNamespaceUri)) {
				continue;
			}

			// 3.6.3.4. If prefix is "xmlns", then set candidate prefix to "xmlns".
			// (handled by getPreferredPrefix)
		}

		// 3.2. Let attrName be a new tuple (attribute namespace, attr's local name).
		// 3.3. If require well-formed is true, and localname set contains attrName, then throw an
		// exception. The serialization of attr would not be well-formed.
		if (
			requireWellFormed &&
			localNameSet.find(
				(tuple) =>
					tuple.localName === attr.localName && tuple.namespaceURI === attr.namespaceURI
			)
		) {
			throw new Error(
				`Can not serialize a duplicate attribute for namespaceURI "${attr.namespaceURI}", localName "${attr.localName}".`
			);
		}

		// 3.4. Append attrName to localname set.
		localNameSet.push({ namespaceURI: attr.namespaceURI, localName: attr.localName });

		// 3.9. If require well-formed is true, and attr's local name contains the character ":"
		// (U+003A COLON) or does not match the XML Name production or equals "xmlns" and attribute
		// namespace is null, then throw an exception. The serialization of attr would not be
		// well-formed.
		if (
			requireWellFormed &&
			(attr.localName.indexOf(':') >= 0 ||
				!isValidXmlName(attr.localName) ||
				(attr.localName === 'xmlns' && attr.namespaceURI === null))
		) {
			throw new Error(
				`Can not serialize an attribute because the localName "${attr.localName}" is not allowed.`
			);
		}

		// (we deviate from the spec here by also throwing if require well-formed is true and
		// candidate prefix contains the character ":" (U+003A COLON) or does not match the XML
		// Name production. The spec assumes that names in the DOM are valid XML names, which the
		// DOM no longer guarantees. See https://github.com/whatwg/html/issues/13542)
		if (
			requireWellFormed &&
			candidatePrefix !== null &&
			(candidatePrefix.indexOf(':') >= 0 || !isValidXmlName(candidatePrefix))
		) {
			throw new Error(
				`Can not serialize an attribute because the prefix "${candidatePrefix}" is not allowed.`
			);
		}

		if (candidatePrefix !== null) {
			if (map.prefixToNamespace(candidatePrefix) !== attr.namespaceURI) {
				// (we deviate from the spec here by only declaring the prefix if it is not in scope
				// for the attribute's namespace yet, which includes the authored prefix used in
				// step 3.6.4.1)
				// 3.6.4.3. Add candidate prefix to map given attribute namespace.
				// 3.6.4.4. Let map value be the empty string if attribute namespace is null, and
				// attribute namespace otherwise.
				// 3.6.4.5. Set local prefixes map[candidate prefix] to map value.
				map.add(candidatePrefix, attr.namespaceURI);

				// 3.6.4.6. Append the following to result, in the order listed:
				// 3.6.4.6.1. " " (U+0020 SPACE);
				// 3.6.4.6.2. "xmlns:";
				// 3.6.4.6.3. candidate prefix;
				// 3.6.4.6.4. "="" (U+003D EQUALS SIGN, U+0022 QUOTATION MARK);
				// 3.6.4.6.5. The result of serializing an attribute value given attribute
				// namespace and require well-formed;
				// 3.6.4.6.6. """ (U+0022 QUOTATION MARK).
				result.push(
					' xmlns:',
					candidatePrefix,
					'="',
					serializeAttributeValue(attr.namespaceURI, requireWellFormed),
					'"'
				);
			} else {
				// Make sure later attributes don't redeclare the prefix used by this attribute.
				// See https://github.com/w3c/DOM-Parsing/issues/75
				map.markPrefixAsUsed(candidatePrefix, attr.namespaceURI);
			}
		}

		// 3.7. Append " " (U+0020 SPACE) to result.
		result.push(' ');

		// 3.8. If candidate prefix is not null, then append to result the concatenation of
		// candidate prefix and ":" (U+003A COLON).
		if (candidatePrefix !== null) {
			result.push(candidatePrefix, ':');
		}

		// 3.10. Append the following to result, in the order listed:
		// 3.10.1. attr's local name;
		// 3.10.2. "="" (U+003D EQUALS SIGN, U+0022 QUOTATION MARK);
		// 3.10.3. The result of serializing an attribute value given attr's value and require
		// well-formed;
		// 3.10.4. """ (U+0022 QUOTATION MARK).
		result.push(
			attr.localName,
			'="',
			serializeAttributeValue(attr.value, requireWellFormed),
			'"'
		);
	}

	// 4. Return result.
}

/**
 * When serializing an attribute value given a string or null attribute value and a boolean require
 * well-formed, run the following steps:
 *
 * @param attributeValue    - The attribute value to serialize
 * @param requireWellFormed - Determines whether the result needs to be well-formed
 *
 * @returns The serialized attribute value
 */
function serializeAttributeValue(
	attributeValue: string | null,
	requireWellFormed: boolean
): string {
	// 1. If require well-formed is true, and attribute value contains characters that are not
	// matched by the XML Char production, then throw an exception. The serialization of attribute
	// value would not be well-formed.
	if (requireWellFormed && attributeValue !== null && !matchesCharProduction(attributeValue)) {
		throw new Error(
			'Can not serialize an attribute value because it contains invalid characters.'
		);
	}

	// 2. If attribute value is null, then return the empty string.
	if (attributeValue === null) {
		return '';
	}

	// 3. Otherwise, return attribute value, first replacing any occurrences of the following:
	return (
		attributeValue
			// 3.1. "&" with "&amp;"
			.replace(/&/g, '&amp;')
			// 3.2. """ with "&quot;"
			.replace(/"/g, '&quot;')
			// 3.3. "<" with "&lt;"
			.replace(/</g, '&lt;')
			// (we deviate from the spec here by also replacing ">" with "&gt;", as described in
			// the note below, see https://github.com/w3c/DOM-Parsing/issues/94)
			.replace(/>/g, '&gt;')
			// 3.4. U+0009 CHARACTER TABULATION with "&#9;"
			.replace(/\t/g, '&#9;')
			// 3.5. U+000A LINE FEED (LF) with "&#xA;"
			.replace(/\n/g, '&#xA;')
			// 3.6. U+000D CARRIAGE RETURN (CR) with "&#xD;"
			.replace(/\r/g, '&#xD;')
	);

	// NOTE: This matches behavior present in browsers, and goes above and beyond the grammar
	// requirement in the XML specification's AttValue production by also replacing ">" characters.
}

/**
 * 3.2.1.2 XML serializing a Document node
 *
 * The algorithm for XML serializing a Document node, given a Document node, a string namespace, a
 * namespace prefix map prefix map, a mutable reference to an integer prefix index, and a boolean
 * require well-formed, must run the following steps:
 *
 * @param node              - The node to serialize
 * @param prefixMap         - The namespace prefix map
 * @param prefixIndex       - A reference to the generated namespace prefix index
 * @param requireWellFormed - Determines whether the result needs to be well-formed
 * @param result            - Array of strings in which to construct the result
 */
function serializeDocumentNode(
	node: Node,
	prefixMap: NamespacePrefixMap,
	prefixIndex: PrefixIndex,
	requireWellFormed: boolean,
	result: string[]
): void {
	const document = node as Document;
	// 1. If require well-formed is true, and node's document element is null, then throw an
	// exception. The serialization of node would not be well-formed.
	if (requireWellFormed && document.documentElement === null) {
		throw new Error('Can not serialize a document with no documentElement.');
	}

	// 2. Otherwise:

	// 2.1. Let serialized document be the empty string.
	// (constructed in-place in result argument)

	// 2.2. For each child of node's children:
	for (const child of document.childNodes) {
		// 2.2.1. Append to serialized document the result of running the XML serialization
		// algorithm given child, inherited ns, map, prefix index, and require well-formed.
		runXmlSerializationAlgorithm(child, prefixMap, prefixIndex, requireWellFormed, result);
	}
	// NOTE: This will serialize any number of ProcessingInstruction and Comment nodes both before
	// and after the document element, as well as at most one DocumentType node. (Text nodes are
	// not allowed as children of a Document.)

	// 2.3. Return serialized document.
}

/**
 * 3.2.1.3 XML serializing a Comment node
 *
 * The algorithm for XML serializing a Comment node, given a Comment node, and a boolean require
 * well-formed, must run the following steps:
 *
 * @param node              - The node to serialize
 * @param requireWellFormed - Determines whether the result needs to be well-formed
 * @param result            - Array of strings in which to construct the result
 */
function serializeCommentNode(node: Node, requireWellFormed: boolean, result: string[]): void {
	const comment = node as Comment;
	// 1. If require well-formed is true, and node's data contains characters that are not matched
	// by the XML Char production or contains "--" (two adjacent U+002D HYPHEN-MINUS characters) or
	// ends with a "-" (U+002D HYPHEN-MINUS) character, then throw an exception. The serialization
	// of node would not be well-formed.
	if (
		requireWellFormed &&
		(!matchesCharProduction(comment.data) ||
			comment.data.indexOf('--') >= 0 ||
			comment.data.endsWith('-'))
	) {
		throw new Error('Can not serialize a comment because it contains invalid characters.');
	}

	// 2. Otherwise, return the concatenation of "<!--", node's data, and "-->".
	result.push('<!--', comment.data, '-->');
}

/**
 * 3.2.1.4 XML serializing a CDATASection node
 *
 * The algorithm for XML serializing a CDATASection node, given a CDATASection node, and a boolean
 * require well-formed, must run the following steps:
 *
 * @param node              - The node to serialize
 * @param requireWellFormed - Determines whether the result needs to be well-formed
 * @param result            - Array of strings in which to construct the result
 */
function serializeCDATASectionNode(node: Node, requireWellFormed: boolean, result: string[]): void {
	const cs = node as CDATASection;

	// 1. Let markup be the concatenation of "<![CDATA[", node's data, and "]]>".
	result.push('<![CDATA[', cs.data, ']]>');

	// 2. Return markup.
}

/**
 * 3.2.1.5 XML serializing a Text node
 *
 * The algorithm for XML serializing a Text node, given a Text node, and a boolean require
 * well-formed, must run the following steps:
 *
 * @param node              - The node to serialize
 * @param requireWellFormed - Determines whether the result needs to be well-formed
 * @param result            - Array of strings in which to construct the result
 */
function serializeTextNode(node: Node, requireWellFormed: boolean, result: string[]): void {
	const text = node as Text;
	// 1. Let markup be node's data.
	let markup = text.data;

	// 2. If require well-formed is true, and markup contains characters that are not matched by
	// the XML Char production, then throw an exception. The serialization of node would not be
	// well-formed.
	if (requireWellFormed && !matchesCharProduction(markup)) {
		throw new Error('Can not serialize a text node because it contains invalid characters.');
	}

	// 3. Replace any occurrences of "&" in markup by "&amp;".
	markup = markup.replace(/&/g, '&amp;');

	// 4. Replace any occurrences of "<" in markup by "&lt;".
	markup = markup.replace(/</g, '&lt;');

	// 5. Replace any occurrences of ">" in markup by "&gt;".
	markup = markup.replace(/>/g, '&gt;');

	// 6. Return markup.
	result.push(markup);
}

/**
 * 3.2.1.6 XML serializing a DocumentFragment node
 *
 * The algorithm for XML serializing a DocumentFragment node, given a DocumentFragment node, a
 * string namespace, a namespace prefix map prefix map, a mutable reference to an integer prefix
 * index, and a boolean require well-formed, must run the following steps:
 *
 * @param node              - The node to serialize
 * @param prefixMap         - The namespace prefix map
 * @param prefixIndex       - A reference to the generated namespace prefix index
 * @param requireWellFormed - Determines whether the result needs to be well-formed
 * @param result            - Array of strings in which to construct the result
 */
function serializeDocumentFragmentNode(
	node: Node,
	prefixMap: NamespacePrefixMap,
	prefixIndex: PrefixIndex,
	requireWellFormed: boolean,
	result: string[]
): void {
	// 1. Let markup be the empty string.
	// (constructed in-place in result argument)

	// 2. For each child of node's children:
	for (const child of node.childNodes) {
		// 2.1. Append to markup the result of running the XML serialization algorithm given child,
		// inherited ns, map, prefix index, and require well-formed.
		runXmlSerializationAlgorithm(child, prefixMap, prefixIndex, requireWellFormed, result);
	}

	// 3. Return markup.
}

/**
 * The serialization of the ID id is the result of the following steps:
 *
 * @param id - The public or system ID to serialize
 *
 * @returns The serialized ID, including quotes
 */
function serializeId(id: string): string {
	// 1. If id contains """ (U+0022 QUOTATION MARK), let q be "'" (U+0027 APOSTROPHE), and let q
	// be """ (U+0022 QUOTATION MARK) otherwise.
	const q = id.includes('"') ? "'" : '"';

	// 2. Return the concatenation of q, id, and q.
	return q + id + q;
}

/**
 * 3.2.1.7 XML serializing a DocumentType node
 *
 * The algorithm for XML serializing a DocumentType node, given a DocumentType node, and a boolean
 * require well-formed, must run the following steps:
 *
 * @param node              - The node to serialize
 * @param requireWellFormed - Determines whether the result needs to be well-formed
 * @param result            - Array of strings in which to construct the result
 */
function serializeDocumentTypeNode(node: Node, requireWellFormed: boolean, result: string[]): void {
	const dt = node as DocumentType;
	// 1. If require well-formed is true, and node's public ID contains characters that are not
	// matched by the XML PubidChar production, then throw an exception. The serialization of node
	// would not be well-formed.
	if (requireWellFormed && !matchesPubidCharProduction(dt.publicId)) {
		throw new Error(
			'Can not serialize a document type because the publicId contains invalid characters.'
		);
	}

	// 2. If require well-formed is true, and node's system ID contains characters that are not
	// matched by the XML Char production or that contains both a """ (U+0022 QUOTATION MARK) and a
	// "'" (U+0027 APOSTROPHE), then throw an exception. The serialization of node would not be
	// well-formed.
	if (
		requireWellFormed &&
		(!matchesCharProduction(dt.systemId) ||
			(dt.systemId.indexOf('"') >= 0 && dt.systemId.indexOf("'") >= 0))
	) {
		throw new Error(
			'Can not serialize a document type because the systemId contains invalid characters.'
		);
	}

	// (we deviate from the spec here by also throwing if require well-formed is true and node's
	// name does not match the XML QName production. The spec assumes that names in the DOM are
	// valid XML names, which the DOM no longer guarantees. See
	// https://github.com/whatwg/html/issues/13542)
	if (requireWellFormed && !isValidXmlQName(dt.name)) {
		throw new Error(
			`Can not serialize a document type because the name "${dt.name}" is not allowed.`
		);
	}

	// 3. Let markup be the empty string.
	// (constructed in-place in result argument)

	// 4. Append "<!DOCTYPE" to markup.
	result.push('<!DOCTYPE');

	// 5. Append " " (U+0020 SPACE) to markup.
	result.push(' ');

	// 6. Append node's name to markup. For a node belonging to an HTML document, the name will be
	// all lowercase.
	// (HTML documents not implemented)
	result.push(dt.name);

	// 7. If node's public ID is not the empty string, then append the following, in the order
	// listed, to markup:
	if (dt.publicId !== '') {
		// 7.1. " " (U+0020 SPACE);
		// 7.2. "PUBLIC";
		// 7.3. " " (U+0020 SPACE);
		// 7.4. the serialization of the ID node's public ID.
		result.push(' PUBLIC ', serializeId(dt.publicId));
	}

	// 8. If node's system ID is not the empty string and node's public ID is the empty string, then
	// append the following, in the order listed, to markup:
	if (dt.systemId !== '' && dt.publicId === '') {
		// 8.1. " " (U+0020 SPACE);
		// 8.2. "SYSTEM".
		result.push(' SYSTEM');
	}

	// 9. If node's system ID is not the empty string, then append the following, in the order
	// listed, to markup:
	if (dt.systemId !== '') {
		// 9.1. " " (U+0020 SPACE);
		// 9.2. the serialization of the ID node's system ID.
		result.push(' ', serializeId(dt.systemId));
	}

	// 10. Append ">" (U+003E GREATER-THAN SIGN) to markup.
	result.push('>');

	// 11. Return markup.
}

/**
 * 3.2.1.8 XML serializing a ProcessingInstruction node
 *
 * The algorithm for XML serializing a ProcessingInstruction node, given a ProcessingInstruction
 * node, and a boolean require well-formed, must run the following steps:
 *
 * @param node              - The node to serialize
 * @param requireWellFormed - Determines whether the result needs to be well-formed
 * @param result            - Array of strings in which to construct the result
 */
function serializeProcessingInstructionNode(
	node: Node,
	requireWellFormed: boolean,
	result: string[]
): void {
	const pi = node as ProcessingInstruction;
	// 1. If require well-formed is true, and node's target contains a ":" (U+003A COLON) character
	// or is an ASCII case-insensitive match for "xml", then throw an exception. The serialization
	// of node would not be well-formed.
	if (requireWellFormed) {
		if (pi.target.indexOf(':') >= 0) {
			throw new Error(
				`Can not serialize a processing instruction because the target "${pi.target}" may not contain ":".`
			);
		}
		if (pi.target.toLowerCase() === 'xml') {
			throw new Error(
				'Can not serialize a processing instruction because "xml" may not be used as target.'
			);
		}
	}

	// 2. If require well-formed is true, and node's data contains characters that are not matched
	// by the XML Char production or contains "?>" (U+003F QUESTION MARK, U+003E GREATER-THAN SIGN),
	// then throw an exception. The serialization of node would not be well-formed.
	if (requireWellFormed && (!matchesCharProduction(pi.data) || pi.data.indexOf('?>') >= 0)) {
		throw new Error(
			'Can not serialize a processing instruction because the data contains invalid characters.'
		);
	}

	// 3. Let markup be the concatenation of the following, in the order listed:
	// 3.1. "<?" (U+003C LESS-THAN SIGN, U+003F QUESTION MARK);
	// 3.2. node's target;
	// 3.3. " " (U+0020 SPACE);
	// 3.4. node's data;
	// 3.5. "?>" (U+003F QUESTION MARK, U+003E GREATER-THAN SIGN).
	result.push('<?', pi.target, ' ', pi.data, '?>');

	// 4. Return markup.
}
