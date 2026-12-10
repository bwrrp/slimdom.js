/**
 * The reasons why single tests of a file are blocked, by test name.
 */
export type BlockReasonByTestName = Record<string, string>;
/**
 * A pattern for the names of tests to block, and the reason. Use it for many tests of a file that
 * fail for the same reason.
 */
export type BlockedTestPattern = [pattern: RegExp, reason: string];
/**
 * The tests of a file to block: by exact name, or by pattern.
 */
export type BlockedTests = BlockReasonByTestName | BlockedTestPattern[];
/**
 * What to block, by path: a directory or file, with the reason as a string, or single tests of a
 * file.
 */
export type Blocklist = Record<string, string | BlockedTests>;
const blocklist: Blocklist = {
	'dom/abort': 'AbortController not implemented',
	'dom/collections': 'This implementation uses arrays instead of collection types',
	'dom/crashtests/adoptNode-reparenting.html': 'iframe not supported',
	'dom/crashtests/append-child-recurse.html': 'Events not implemented',
	'dom/crashtests/appendChild-document.html': 'Events not implemented',
	'dom/crashtests/normalize-crash.html': 'Selection (getSelection) not implemented',
	'dom/events': 'Events not implemented',
	'dom/historical-mutation-events.html': 'Events not implemented',
	'dom/lists': 'DOMTokenList (Element#classList) not implemented',
	'dom/nodes/attach-shadow-realm-after-adoption.html': 'iframe not supported',
	'dom/nodes/attr-identity-preserved-across-gc.html':
		'iframe and garbage collection not supported',
	'dom/nodes/attr-realm-preserved-across-adoption.html': 'iframe not supported',
	'dom/nodes/crashtests/adopt-shadow-host-with-live-collection.html':
		'Shadow DOM not implemented',
	'dom/nodes/crashtests/attribute-index-when-no-attributes.html':
		'This implementation uses arrays instead of collection types',
	'dom/nodes/crashtests/replaceChild-host-including-ancestor-crash.html':
		'Automatic globals by element id not implemented',
	'dom/nodes/create-element-realm-after-adoption.html': 'iframe not supported',
	'dom/nodes/Document-contentType': 'Document#contentType not implemented',
	'dom/nodes/attributes.html': {
		'Attributes should work in document fragments.':
			'Element#attributes not implemented as NamedNodeMap',
		'getAttributeNames tests': 'Element#getAttributeNames not implemented',
		'Only lowercase attributes are returned on HTML elements (upper case attribute)':
			'HTML attribute lowercasing not implemented',
		'Only lowercase attributes are returned on HTML elements (mixed case attribute)':
			'HTML attribute lowercasing not implemented',
		'Own property correctness with basic attributes':
			'Element#attributes not implemented as NamedNodeMap',
		'Own property correctness with non-namespaced attribute before same-name namespaced one':
			'Element#attributes not implemented as NamedNodeMap',
		'Own property correctness with namespaced attribute before same-name non-namespaced one':
			'Element#attributes not implemented as NamedNodeMap',
		'Own property correctness with two namespaced attributes with the same name-with-prefix':
			'Element#attributes not implemented as NamedNodeMap',
		'Own property names should only include all-lowercase qualified names for an HTML element in an HTML document':
			'Element#attributes not implemented as NamedNodeMap',
		'Own property names should include all qualified names for a non-HTML element in an HTML document':
			'Element#attributes not implemented as NamedNodeMap',
		'Own property names should include all qualified names for an HTML element in a non-HTML document':
			'Element#attributes not implemented as NamedNodeMap',
		'setAttribute should lowercase its name argument (upper case attribute)':
			'HTML attribute lowercasing not implemented',
		'setAttribute should lowercase its name argument (mixed case attribute)':
			'HTML attribute lowercasing not implemented',
		'setAttributeNode, if it fires mutation events, should fire one with the new node when resetting an existing attribute (outer shell)':
			'Mutation events not implemented',
		'toggleAttribute should lowercase its name argument (mixed case attribute)':
			'HTML attribute lowercasing not implemented',
		'toggleAttribute should lowercase its name argument (upper case attribute)':
			'HTML attribute lowercasing not implemented',
		'Toggling element with inline style should make inline style disappear':
			'style property not implemented',
		'Basic functionality should be intact. (toggleAttribute)':
			'Looser name validation of the DOM standard (2025) not implemented',
		'Basic functionality should be intact.':
			'Looser name validation of the DOM standard (2025) not implemented',
	},
	'dom/nodes/attributes-namednodemap.html':
		'This implementation uses arrays instead of collection types',
	'dom/nodes/case.html': 'HTML case behavior not implemented',
	'dom/nodes/ChildNode-after.html': {
		'Comment.after() with only one element as an argument.':
			'HTML-specific serialization not implemented',
		'Comment.after() with one element and text as arguments.':
			'HTML-specific serialization not implemented',
		'Comment.after() with context object itself and node as the arguments, switching positions.':
			'HTML-specific serialization not implemented',
		'Comment.after() with all siblings of child as arguments.':
			'HTML-specific serialization not implemented',
		'Comment.before() with some siblings of child as arguments; no changes in tree; viable sibling is first child.':
			'HTML-specific serialization not implemented (nice, copy paste error in this test name)',
		'Comment.after() with some siblings of child as arguments; no changes in tree.':
			'HTML-specific serialization not implemented',
		'Comment.after() when pre-insert behaves like append.':
			'HTML-specific serialization not implemented',
		'Comment.after() with one sibling of child and text as arguments.':
			'HTML-specific serialization not implemented',
		'Element.after() without any argument.': 'HTML-specific serialization not implemented',
		'Element.after() with null as an argument.': 'HTML-specific serialization not implemented',
		'Element.after() with undefined as an argument.':
			'HTML-specific serialization not implemented',
		'Element.after() with only text as an argument.':
			'HTML-specific serialization not implemented',
		'Element.after() with only one element as an argument.':
			'HTML-specific serialization not implemented',
		'Element.after() with one element and text as arguments.':
			'HTML-specific serialization not implemented',
		'Element.after() with context object itself as the argument.':
			'HTML-specific serialization not implemented',
		'Element.after() with context object itself and node as the arguments, switching positions.':
			'HTML-specific serialization not implemented',
		'Element.after() with all siblings of child as arguments.':
			'HTML-specific serialization not implemented',
		'Element.before() with some siblings of child as arguments; no changes in tree; viable sibling is first child.':
			'HTML-specific serialization not implemented (another copy-paste error in test name)',
		'Element.after() with some siblings of child as arguments; no changes in tree.':
			'HTML-specific serialization not implemented',
		'Element.after() when pre-insert behaves like append.':
			'HTML-specific serialization not implemented',
		'Element.after() with one sibling of child and text as arguments.':
			'HTML-specific serialization not implemented',
		'Text.after() with only one element as an argument.':
			'HTML-specific serialization not implemented',
		'Text.after() with one element and text as arguments.':
			'HTML-specific serialization not implemented',
		'Text.after() with context object itself and node as the arguments, switching positions.':
			'HTML-specific serialization not implemented',
		'Text.after() with all siblings of child as arguments.':
			'HTML-specific serialization not implemented',
		'Text.before() with some siblings of child as arguments; no changes in tree; viable sibling is first child.':
			'HTML-specific serialization not implemented (copy-paste error in test name)',
		'Text.after() with some siblings of child as arguments; no changes in tree.':
			'HTML-specific serialization not implemented',
		'Text.after() when pre-insert behaves like append.':
			'HTML-specific serialization not implemented',
		'Text.after() with one sibling of child and text as arguments.':
			'HTML-specific serialization not implemented',
	},
	'dom/nodes/ChildNode-before.html': {
		'Comment.before() with only one element as an argument.':
			'HTML-specific serialization not implemented',
		'Comment.before() with one element and text as arguments.':
			'HTML-specific serialization not implemented',
		'Comment.before() with context object itself and node as the arguments, switching positions.':
			'HTML-specific serialization not implemented',
		'Comment.before() with all siblings of child as arguments.':
			'HTML-specific serialization not implemented',
		'Comment.before() with some siblings of child as arguments; no changes in tree; viable sibling is first child.':
			'HTML-specific serialization not implemented',
		'Comment.before() with some siblings of child as arguments; no changes in tree.':
			'HTML-specific serialization not implemented',
		'Comment.before() when pre-insert behaves like prepend.':
			'HTML-specific serialization not implemented',
		'Comment.before() with one sibling of child and text as arguments.':
			'HTML-specific serialization not implemented',
		'Element.before() without any argument.': 'HTML-specific serialization not implemented',
		'Element.before() with null as an argument.': 'HTML-specific serialization not implemented',
		'Element.before() with undefined as an argument.':
			'HTML-specific serialization not implemented',
		'Element.before() with only text as an argument.':
			'HTML-specific serialization not implemented',
		'Element.before() with only one element as an argument.':
			'HTML-specific serialization not implemented',
		'Element.before() with one element and text as arguments.':
			'HTML-specific serialization not implemented',
		'Element.before() with context object itself as the argument.':
			'HTML-specific serialization not implemented',
		'Element.before() with context object itself and node as the arguments, switching positions.':
			'HTML-specific serialization not implemented',
		'Element.before() with all siblings of child as arguments.':
			'HTML-specific serialization not implemented',
		'Element.before() with some siblings of child as arguments; no changes in tree; viable sibling is first child.':
			'HTML-specific serialization not implemented',
		'Element.before() with some siblings of child as arguments; no changes in tree.':
			'HTML-specific serialization not implemented',
		'Element.before() when pre-insert behaves like prepend.':
			'HTML-specific serialization not implemented',
		'Element.before() with one sibling of child and text as arguments.':
			'HTML-specific serialization not implemented',
		'Text.before() with only one element as an argument.':
			'HTML-specific serialization not implemented',
		'Text.before() with one element and text as arguments.':
			'HTML-specific serialization not implemented',
		'Text.before() with context object itself and node as the arguments, switching positions.':
			'HTML-specific serialization not implemented',
		'Text.before() with all siblings of child as arguments.':
			'HTML-specific serialization not implemented',
		'Text.before() with some siblings of child as arguments; no changes in tree; viable sibling is first child.':
			'HTML-specific serialization not implemented',
		'Text.before() with some siblings of child as arguments; no changes in tree.':
			'HTML-specific serialization not implemented',
		'Text.before() when pre-insert behaves like prepend.':
			'HTML-specific serialization not implemented',
		'Text.before() with one sibling of child and text as arguments.':
			'HTML-specific serialization not implemented',
	},
	'dom/nodes/ChildNode-replaceWith.html': {
		'Comment.replaceWith() with only one element as an argument.':
			'HTML-specific serialization not implemented',
		'Comment.replaceWith() with sibling of child as arguments.':
			'HTML-specific serialization not implemented',
		'Comment.replaceWith() with one sibling of child and text as arguments.':
			'HTML-specific serialization not implemented',
		'Comment.replaceWith() with one sibling of child and child itself as arguments.':
			'HTML-specific serialization not implemented',
		'Comment.replaceWith() with one element and text as arguments.':
			'HTML-specific serialization not implemented',
		'Comment.replaceWith() on a parentless child with two elements as arguments.':
			'HTML-specific serialization not implemented',
		'Element.replaceWith() with only one element as an argument.':
			'HTML-specific serialization not implemented',
		'Element.replaceWith() with sibling of child as arguments.':
			'HTML-specific serialization not implemented',
		'Element.replaceWith() with one sibling of child and text as arguments.':
			'HTML-specific serialization not implemented',
		'Element.replaceWith() with one sibling of child and child itself as arguments.':
			'HTML-specific serialization not implemented',
		'Element.replaceWith() with one element and text as arguments.':
			'HTML-specific serialization not implemented',
		'Element.replaceWith() on a parentless child with two elements as arguments.':
			'HTML-specific serialization not implemented',
		'Text.replaceWith() with only one element as an argument.':
			'HTML-specific serialization not implemented',
		'Text.replaceWith() with sibling of child as arguments.':
			'HTML-specific serialization not implemented',
		'Text.replaceWith() with one sibling of child and text as arguments.':
			'HTML-specific serialization not implemented',
		'Text.replaceWith() with one sibling of child and child itself as arguments.':
			'HTML-specific serialization not implemented',
		'Text.replaceWith() with one element and text as arguments.':
			'HTML-specific serialization not implemented',
		'Text.replaceWith() on a parentless child with two elements as arguments.':
			'HTML-specific serialization not implemented',
	},
	'dom/nodes/Comment-constructor.html':
		'ownerDocument does not match document used in test runner',
	'dom/nodes/Document-characterSet-normalization-1.html': 'Document#characterSet not implemented',
	'dom/nodes/Document-characterSet-normalization-2.html': 'Document#characterSet not implemented',
	'dom/nodes/Document-constructor.html': {
		'new Document(): URL parsing': 'HTMLAnchorElement not implemented',
	},
	'dom/nodes/Document-createAttribute.html': {
		'HTML document.createAttribute("TITLE")': 'HTML attribute lowercasing not implemented',
		'HTML document.createAttribute("X")': 'HTML attribute lowercasing not implemented',
		'HTML document.createAttribute("invalid^Name")':
			'Looser name validation of the DOM standard (2025) not implemented',
		'XML document.createAttribute("invalid^Name")':
			'Looser name validation of the DOM standard (2025) not implemented',
		'HTML document.createAttribute("\\\\")':
			'Looser name validation of the DOM standard (2025) not implemented',
		'XML document.createAttribute("\\\\")':
			'Looser name validation of the DOM standard (2025) not implemented',
		'HTML document.createAttribute("\'")':
			'Looser name validation of the DOM standard (2025) not implemented',
		'XML document.createAttribute("\'")':
			'Looser name validation of the DOM standard (2025) not implemented',
		'HTML document.createAttribute("\\"")':
			'Looser name validation of the DOM standard (2025) not implemented',
		'XML document.createAttribute("\\"")':
			'Looser name validation of the DOM standard (2025) not implemented',
		'HTML document.createAttribute("0")':
			'Looser name validation of the DOM standard (2025) not implemented',
		'XML document.createAttribute("0")':
			'Looser name validation of the DOM standard (2025) not implemented',
		'HTML document.createAttribute("0:a")':
			'Looser name validation of the DOM standard (2025) not implemented',
		'XML document.createAttribute("0:a")':
			'Looser name validation of the DOM standard (2025) not implemented',
		'HTML document.createAttribute("~")':
			'Looser name validation of the DOM standard (2025) not implemented',
		'XML document.createAttribute("~")':
			'Looser name validation of the DOM standard (2025) not implemented',
	},
	'dom/nodes/Document-createCDATASection.html': 'HTML documents not implemented',
	'dom/nodes/Document-createElement.html': 'Document load using iframe not implemented',
	'dom/nodes/Document-createElement-namespace.html': 'DOMParser / contentType not implemented',
	'dom/nodes/Document-createElement-namespace-tests':
		'Document load using iframe not implemented',
	'dom/nodes/Document-createElementNS.html': 'Document load using iframe not implemented',
	'dom/nodes/Document-createEvent.https.html': 'Document#createEvent not implemented',
	'dom/nodes/Document-createTreeWalker.html': 'Document#createTreeWalker not implemented',
	'dom/nodes/Document-getElementById.html': 'Document#getElementById not implemented',
	'dom/nodes/Document-getElementsByClassName.html':
		'Document#getElementsByClassName not implemented',
	'dom/nodes/Document-getElementsByTagName.html': {
		Interfaces: 'This implementation uses arrays instead of collection types',
		"Shouldn't be able to set unsigned properties on a HTMLCollection (non-strict mode)":
			'This implementation uses arrays instead of collection types',
		"Shouldn't be able to set unsigned properties on a HTMLCollection (strict mode)":
			'This implementation uses arrays instead of collection types',
		'Should be able to set expando shadowing a proto prop (item)':
			'This implementation uses arrays instead of collection types',
		'Should be able to set expando shadowing a proto prop (namedItem)':
			'This implementation uses arrays instead of collection types',
		'hasOwnProperty, getOwnPropertyDescriptor, getOwnPropertyNames':
			'This implementation uses arrays instead of collection types',
		'HTML element with uppercase tagName never matches in HTML Documents':
			'HTML casing not implemented',
		'Element in HTML namespace, no prefix, non-ascii characters in name':
			'HTML casing not implemented',
		'Element in HTML namespace, prefix, non-ascii characters in name':
			'HTML casing not implemented',
		'getElementsByTagName() should be a live collection':
			'Result is not live in this implementation',
	},
	'dom/nodes/Document-getElementsByTagNameNS.html': {
		'Document.getElementsByTagNameNS':
			'This implementation uses arrays instead of collection types',
		'getElementsByTagNameNS() should be a live collection':
			'Result is not live in this implementation',
	},
	'dom/nodes/Document-URL.html': 'Document#URL not implemented',
	'dom/nodes/DocumentFragment-constructor.html':
		'ownerDocument does not match document used in test runner',
	'dom/nodes/DocumentFragment-getElementById.html':
		'getElementById and innerHTML setter not implemented',
	'dom/nodes/DocumentFragment-querySelectorAll-after-modification.html':
		'DocumentFragment#querySelectorAll not implemented',
	'dom/nodes/DOMImplementation-createDocument.html': {
		'createDocument test: metadata for "http://www.w3.org/1999/xhtml","",null':
			'HTML contentType not implemented',
		'createDocument test: metadata for "http://www.w3.org/2000/svg","",null':
			'SVG contentType not implemented',
		'createDocument test: null,"\u037efoo",null,null':
			'Looser name validation of the DOM standard (2025) not implemented',
		'createDocument test: metadata for null,"\u037efoo",null':
			'Looser name validation of the DOM standard (2025) not implemented',
		'createDocument test: characterSet aliases for null,"\u037efoo",null':
			'Looser name validation of the DOM standard (2025) not implemented',
		'createDocument test: null,"f}oo",null,null':
			'Looser name validation of the DOM standard (2025) not implemented',
		'createDocument test: metadata for null,"f}oo",null':
			'Looser name validation of the DOM standard (2025) not implemented',
		'createDocument test: characterSet aliases for null,"f}oo",null':
			'Looser name validation of the DOM standard (2025) not implemented',
		'createDocument test: null,"foo}",null,null':
			'Looser name validation of the DOM standard (2025) not implemented',
		'createDocument test: metadata for null,"foo}",null':
			'Looser name validation of the DOM standard (2025) not implemented',
		'createDocument test: characterSet aliases for null,"foo}",null':
			'Looser name validation of the DOM standard (2025) not implemented',
		'createDocument test: null,"\\ufffffoo",null,null':
			'Looser name validation of the DOM standard (2025) not implemented',
		'createDocument test: metadata for null,"\\ufffffoo",null':
			'Looser name validation of the DOM standard (2025) not implemented',
		'createDocument test: characterSet aliases for null,"\\ufffffoo",null':
			'Looser name validation of the DOM standard (2025) not implemented',
		'createDocument test: null,"f\\uffffoo",null,null':
			'Looser name validation of the DOM standard (2025) not implemented',
		'createDocument test: metadata for null,"f\\uffffoo",null':
			'Looser name validation of the DOM standard (2025) not implemented',
		'createDocument test: characterSet aliases for null,"f\\uffffoo",null':
			'Looser name validation of the DOM standard (2025) not implemented',
		'createDocument test: null,"foo\\uffff",null,null':
			'Looser name validation of the DOM standard (2025) not implemented',
		'createDocument test: metadata for null,"foo\\uffff",null':
			'Looser name validation of the DOM standard (2025) not implemented',
		'createDocument test: characterSet aliases for null,"foo\\uffff",null':
			'Looser name validation of the DOM standard (2025) not implemented',
		'createDocument test: null,"f<oo",null,null':
			'Looser name validation of the DOM standard (2025) not implemented',
		'createDocument test: metadata for null,"f<oo",null':
			'Looser name validation of the DOM standard (2025) not implemented',
		'createDocument test: characterSet aliases for null,"f<oo",null':
			'Looser name validation of the DOM standard (2025) not implemented',
		'createDocument test: null,"f:o:o",null,"NAMESPACE_ERR"':
			'Looser name validation of the DOM standard (2025) not implemented',
		'createDocument test: undefined,"f::oo",null,"NAMESPACE_ERR"':
			'Looser name validation of the DOM standard (2025) not implemented',
		'createDocument test: "http://example.com/","fo<o",null,null':
			'Looser name validation of the DOM standard (2025) not implemented',
		'createDocument test: metadata for "http://example.com/","fo<o",null':
			'Looser name validation of the DOM standard (2025) not implemented',
		'createDocument test: characterSet aliases for "http://example.com/","fo<o",null':
			'Looser name validation of the DOM standard (2025) not implemented',
		'createDocument test: "http://example.com/","f:o:o",null,null':
			'Looser name validation of the DOM standard (2025) not implemented',
		'createDocument test: metadata for "http://example.com/","f:o:o",null':
			'Looser name validation of the DOM standard (2025) not implemented',
		'createDocument test: characterSet aliases for "http://example.com/","f:o:o",null':
			'Looser name validation of the DOM standard (2025) not implemented',
		'createDocument test: "http://example.com/","f::oo",null,null':
			'Looser name validation of the DOM standard (2025) not implemented',
		'createDocument test: metadata for "http://example.com/","f::oo",null':
			'Looser name validation of the DOM standard (2025) not implemented',
		'createDocument test: characterSet aliases for "http://example.com/","f::oo",null':
			'Looser name validation of the DOM standard (2025) not implemented',
		'createDocument test: "http://example.com/","0:a",null,null':
			'Looser name validation of the DOM standard (2025) not implemented',
		'createDocument test: metadata for "http://example.com/","0:a",null':
			'Looser name validation of the DOM standard (2025) not implemented',
		'createDocument test: characterSet aliases for "http://example.com/","0:a",null':
			'Looser name validation of the DOM standard (2025) not implemented',
		'createDocument test: "http://example.com/","a:\u037e",null,null':
			'Looser name validation of the DOM standard (2025) not implemented',
		'createDocument test: metadata for "http://example.com/","a:\u037e",null':
			'Looser name validation of the DOM standard (2025) not implemented',
		'createDocument test: characterSet aliases for "http://example.com/","a:\u037e",null':
			'Looser name validation of the DOM standard (2025) not implemented',
		'createDocument test: "http://example.com/","a:\u0300",null,null':
			'Looser name validation of the DOM standard (2025) not implemented',
		'createDocument test: metadata for "http://example.com/","a:\u0300",null':
			'Looser name validation of the DOM standard (2025) not implemented',
		'createDocument test: characterSet aliases for "http://example.com/","a:\u0300",null':
			'Looser name validation of the DOM standard (2025) not implemented',
		'createDocument test: "http://example.com/","\u0300:a",null,null':
			'Looser name validation of the DOM standard (2025) not implemented',
		'createDocument test: metadata for "http://example.com/","\u0300:a",null':
			'Looser name validation of the DOM standard (2025) not implemented',
		'createDocument test: characterSet aliases for "http://example.com/","\u0300:a",null':
			'Looser name validation of the DOM standard (2025) not implemented',
		'createDocument test: "http://example.com/","\u037e:a",null,null':
			'Looser name validation of the DOM standard (2025) not implemented',
		'createDocument test: metadata for "http://example.com/","\u037e:a",null':
			'Looser name validation of the DOM standard (2025) not implemented',
		'createDocument test: characterSet aliases for "http://example.com/","\u037e:a",null':
			'Looser name validation of the DOM standard (2025) not implemented',
		'createDocument test: "http://example.com/","prefix::local",null,null':
			'Looser name validation of the DOM standard (2025) not implemented',
		'createDocument test: metadata for "http://example.com/","prefix::local",null':
			'Looser name validation of the DOM standard (2025) not implemented',
		'createDocument test: characterSet aliases for "http://example.com/","prefix::local",null':
			'Looser name validation of the DOM standard (2025) not implemented',
	},
	'dom/nodes/DOMImplementation-createDocument-with-null-browsing-context-crash.html':
		'Automatic globals by element id not implemented',
	'dom/nodes/DOMImplementation-createHTMLDocument.html':
		'HTML*Element interfaces not implemented',
	'dom/nodes/DOMImplementation-createHTMLDocument-with-null-browsing-context-crash.html':
		'Automatic globals by element id not implemented',
	'dom/nodes/DOMImplementation-createHTMLDocument-with-saved-implementation.html':
		'iframe not implemented',
	'dom/nodes/DOMImplementation-hasFeature.html': 'DOMImplementation#hasFeature not implemented',
	'dom/nodes/Element-children.html': 'Element#children not implemented as HTMLCollection',
	'dom/nodes/Element-classlist.html': 'Element#classList not implemented',
	'dom/nodes/Element-closest-null-selectors.html': 'Element#closest not implemented',
	'dom/nodes/Element-closest.html': 'Element#closest not implemented',
	'dom/nodes/Element-getElementsByClassName.html':
		'Element#getElementsByClassName not implemented',
	'dom/nodes/Element-getElementsByTagName.html': {
		Interfaces: 'This implementation uses arrays instead of collection types',
		"Shouldn't be able to set unsigned properties on a HTMLCollection (non-strict mode)":
			'This implementation uses arrays instead of collection types',
		"Shouldn't be able to set unsigned properties on a HTMLCollection (strict mode)":
			'This implementation uses arrays instead of collection types',
		'Should be able to set expando shadowing a proto prop (item)':
			'This implementation uses arrays instead of collection types',
		'Should be able to set expando shadowing a proto prop (namedItem)':
			'This implementation uses arrays instead of collection types',
		'hasOwnProperty, getOwnPropertyDescriptor, getOwnPropertyNames':
			'This implementation uses arrays instead of collection types',
		'HTML element with uppercase tagName never matches in HTML Documents':
			'HTML casing not implemented',
		'Element in HTML namespace, no prefix, non-ascii characters in name':
			'HTML casing not implemented',
		'Element in HTML namespace, prefix, non-ascii characters in name':
			'HTML casing not implemented',
		'getElementsByTagName() should be a live collection':
			'Result is not live in this implementation',
	},
	'dom/nodes/Element-getElementsByTagName-change-document-HTMLNess.html':
		'HTML casing not implemented',
	'dom/nodes/Element-getElementsByTagNameNS.html': {
		'Element.getElementsByTagNameNS':
			'This implementation uses arrays instead of collection types',
		'getElementsByTagNameNS() should be a live collection':
			'Result is not live in this implementation',
		'Empty string namespace': 'Test expects createElement to use HTML namespace',
		"getElementsByTagNameNS('http://www.w3.org/1999/xhtml', '*')":
			'Test expects createElement to use HTML namespace',
	},
	'dom/nodes/Element-hasAttribute.html': {
		'hasAttribute should work with all attribute casings':
			'HTML case insensitivity not implemented',
	},
	'dom/nodes/Element-insertAdjacentElement.html': 'Element#insertAdjacentElement not implemented',
	'dom/nodes/Element-insertAdjacentText.html': 'Element#insertAdjacentText not implemented',
	'dom/nodes/Element-matches-complex-nth-last-of-type.html': 'Element#matches not implemented',
	'dom/nodes/Element-matches-disabled-pseudo-class.html': 'Element#matches not implemented',
	'dom/nodes/Element-matches.html': 'Element#matches not implemented',
	'dom/nodes/Element-matches-namespaced-elements.html': 'Element#matches not implemented',
	'dom/nodes/Element-querySelectorAll-context-element.html':
		'ParentNode#querySelector* not implemented',
	'dom/nodes/Element-setAttribute.html': {
		'setAttribute should lowercase before setting': 'HTML casing not implemented',
	},
	'dom/nodes/Element-setAttribute-crbug-1138487.html': 'HTML casing not implemented',
	'dom/nodes/Element-tagName-adopt.html': 'HTML tagName uppercasing not implemented',
	'dom/nodes/Element-tagName.html': 'HTML tagName uppercasing not implemented',
	'dom/nodes/Element-webkitMatchesSelector.html': 'Element#webkitMatchesSelector not implemented',
	'dom/nodes/getElementById-namespaced-id.html': 'HTML form association not implemented',
	'dom/nodes/getElementsByClassName-32.html': 'getElementsByClassName not implemented',
	'dom/nodes/getElementsByClassName-empty-set.html': 'getElementsByClassName not implemented',
	'dom/nodes/getElementsByClassName-whitespace-class-names.html':
		'getElementsByClassName not implemented',
	'dom/nodes/insert-adjacent.html':
		'Element#insertAdjacentElement / Element#insertAdjacentText not implemented',
	'dom/nodes/moveBefore': 'Node#moveBefore not implemented',
	'dom/nodes/MutationObserver-attributes.html': 'Element#id not implemented',
	'dom/nodes/MutationObserver-callback-arguments.html': 'className setter not implemented',
	'dom/nodes/MutationObserver-cross-realm-callback-report-exception.html': 'iframe not supported',
	'dom/nodes/MutationObserver-disconnect.html': 'Element#id not implemented',
	'dom/nodes/MutationObserver-document.html': 'Running script during parsing not implemented',
	'dom/nodes/MutationObserver-inner-outer.html':
		'Element#innerHTML / Element#outerHTML setters not implemented',
	'dom/nodes/MutationObserver-nested-crash.html':
		'Automatic globals by element id not implemented',
	'dom/nodes/MutationObserver-sanity.html': {
		'Should throw if attributeFilter is present and attributes is false':
			'attributeFilter not implemented',
	},
	'dom/nodes/MutationObserver-takeRecords.html': {
		'All records present': 'className and id setters not implemented',
	},
	'dom/nodes/MutationObserver-xml-parser.xhtml': 'Running script during parsing not implemented',
	'dom/nodes/name-validation.html':
		'Looser name validation of the DOM standard (2025) not implemented',
	'dom/nodes/namespaced-attribute-mutations.html':
		'HTML attribute behavior (styles, event handlers, forms) not implemented',
	'dom/nodes/Node-baseURI.html': 'Node#baseURI not implemented',
	'dom/nodes/Node-childNodes-cache-2.html': 'Element#id not implemented',
	'dom/nodes/Node-childNodes-cache.html': 'Element#id not implemented',
	'dom/nodes/Node-childNodes.html': 'Node#childNodes not implemented as HTMLCollection',
	'dom/nodes/Node-cloneNode-parser-created-names.html':
		'HTML serialization not implemented: outerHTML serializes HTML documents as XML',
	'dom/nodes/Node-cloneNode.html': {
		'createElement(a)': 'HTMLElement interfaces not implemented',
		'createElement(abbr)': 'HTMLElement interfaces not implemented',
		'createElement(acronym)': 'HTMLElement interfaces not implemented',
		'createElement(address)': 'HTMLElement interfaces not implemented',
		'createElement(area)': 'HTMLElement interfaces not implemented',
		'createElement(article)': 'HTMLElement interfaces not implemented',
		'createElement(aside)': 'HTMLElement interfaces not implemented',
		'createElement(audio)': 'HTMLElement interfaces not implemented',
		'createElement(b)': 'HTMLElement interfaces not implemented',
		'createElement(base)': 'HTMLElement interfaces not implemented',
		'createElement(bdi)': 'HTMLElement interfaces not implemented',
		'createElement(bdo)': 'HTMLElement interfaces not implemented',
		'createElement(bgsound)': 'HTMLElement interfaces not implemented',
		'createElement(big)': 'HTMLElement interfaces not implemented',
		'createElement(blockquote)': 'HTMLElement interfaces not implemented',
		'createElement(body)': 'HTMLElement interfaces not implemented',
		'createElement(br)': 'HTMLElement interfaces not implemented',
		'createElement(button)': 'HTMLElement interfaces not implemented',
		'createElement(canvas)': 'HTMLElement interfaces not implemented',
		'createElement(caption)': 'HTMLElement interfaces not implemented',
		'createElement(center)': 'HTMLElement interfaces not implemented',
		'createElement(cite)': 'HTMLElement interfaces not implemented',
		'createElement(code)': 'HTMLElement interfaces not implemented',
		'createElement(col)': 'HTMLElement interfaces not implemented',
		'createElement(colgroup)': 'HTMLElement interfaces not implemented',
		'createElement(data)': 'HTMLElement interfaces not implemented',
		'createElement(datalist)': 'HTMLElement interfaces not implemented',
		'createElement(dialog)': 'HTMLElement interfaces not implemented',
		'createElement(dd)': 'HTMLElement interfaces not implemented',
		'createElement(del)': 'HTMLElement interfaces not implemented',
		'createElement(details)': 'HTMLElement interfaces not implemented',
		'createElement(dfn)': 'HTMLElement interfaces not implemented',
		'createElement(dir)': 'HTMLElement interfaces not implemented',
		'createElement(div)': 'HTMLElement interfaces not implemented',
		'createElement(dl)': 'HTMLElement interfaces not implemented',
		'createElement(dt)': 'HTMLElement interfaces not implemented',
		'createElement(embed)': 'HTMLElement interfaces not implemented',
		'createElement(fieldset)': 'HTMLElement interfaces not implemented',
		'createElement(figcaption)': 'HTMLElement interfaces not implemented',
		'createElement(figure)': 'HTMLElement interfaces not implemented',
		'createElement(font)': 'HTMLElement interfaces not implemented',
		'createElement(footer)': 'HTMLElement interfaces not implemented',
		'createElement(form)': 'HTMLElement interfaces not implemented',
		'createElement(frame)': 'HTMLElement interfaces not implemented',
		'createElement(frameset)': 'HTMLElement interfaces not implemented',
		'createElement(h1)': 'HTMLElement interfaces not implemented',
		'createElement(h2)': 'HTMLElement interfaces not implemented',
		'createElement(h3)': 'HTMLElement interfaces not implemented',
		'createElement(h4)': 'HTMLElement interfaces not implemented',
		'createElement(h5)': 'HTMLElement interfaces not implemented',
		'createElement(h6)': 'HTMLElement interfaces not implemented',
		'createElement(head)': 'HTMLElement interfaces not implemented',
		'createElement(header)': 'HTMLElement interfaces not implemented',
		'createElement(hgroup)': 'HTMLElement interfaces not implemented',
		'createElement(hr)': 'HTMLElement interfaces not implemented',
		'createElement(html)': 'HTMLElement interfaces not implemented',
		'createElement(i)': 'HTMLElement interfaces not implemented',
		'createElement(iframe)': 'HTMLElement interfaces not implemented',
		'createElement(img)': 'HTMLElement interfaces not implemented',
		'createElement(input)': 'HTMLElement interfaces not implemented',
		'createElement(ins)': 'HTMLElement interfaces not implemented',
		'createElement(isindex)': 'HTMLElement interfaces not implemented',
		'createElement(kbd)': 'HTMLElement interfaces not implemented',
		'createElement(label)': 'HTMLElement interfaces not implemented',
		'createElement(legend)': 'HTMLElement interfaces not implemented',
		'createElement(li)': 'HTMLElement interfaces not implemented',
		'createElement(link)': 'HTMLElement interfaces not implemented',
		'createElement(main)': 'HTMLElement interfaces not implemented',
		'createElement(map)': 'HTMLElement interfaces not implemented',
		'createElement(mark)': 'HTMLElement interfaces not implemented',
		'createElement(marquee)': 'HTMLElement interfaces not implemented',
		'createElement(meta)': 'HTMLElement interfaces not implemented',
		'createElement(meter)': 'HTMLElement interfaces not implemented',
		'createElement(nav)': 'HTMLElement interfaces not implemented',
		'createElement(nobr)': 'HTMLElement interfaces not implemented',
		'createElement(noframes)': 'HTMLElement interfaces not implemented',
		'createElement(noscript)': 'HTMLElement interfaces not implemented',
		'createElement(object)': 'HTMLElement interfaces not implemented',
		'createElement(ol)': 'HTMLElement interfaces not implemented',
		'createElement(optgroup)': 'HTMLElement interfaces not implemented',
		'createElement(option)': 'HTMLElement interfaces not implemented',
		'createElement(output)': 'HTMLElement interfaces not implemented',
		'createElement(p)': 'HTMLElement interfaces not implemented',
		'createElement(param)': 'HTMLElement interfaces not implemented',
		'createElement(pre)': 'HTMLElement interfaces not implemented',
		'createElement(progress)': 'HTMLElement interfaces not implemented',
		'createElement(q)': 'HTMLElement interfaces not implemented',
		'createElement(rp)': 'HTMLElement interfaces not implemented',
		'createElement(rt)': 'HTMLElement interfaces not implemented',
		'createElement(ruby)': 'HTMLElement interfaces not implemented',
		'createElement(s)': 'HTMLElement interfaces not implemented',
		'createElement(samp)': 'HTMLElement interfaces not implemented',
		'createElement(script)': 'HTMLElement interfaces not implemented',
		'createElement(section)': 'HTMLElement interfaces not implemented',
		'createElement(select)': 'HTMLElement interfaces not implemented',
		'createElement(small)': 'HTMLElement interfaces not implemented',
		'createElement(source)': 'HTMLElement interfaces not implemented',
		'createElement(spacer)': 'HTMLElement interfaces not implemented',
		'createElement(span)': 'HTMLElement interfaces not implemented',
		'createElement(strike)': 'HTMLElement interfaces not implemented',
		'createElement(style)': 'HTMLElement interfaces not implemented',
		'createElement(sub)': 'HTMLElement interfaces not implemented',
		'createElement(summary)': 'HTMLElement interfaces not implemented',
		'createElement(sup)': 'HTMLElement interfaces not implemented',
		'createElement(table)': 'HTMLElement interfaces not implemented',
		'createElement(tbody)': 'HTMLElement interfaces not implemented',
		'createElement(td)': 'HTMLElement interfaces not implemented',
		'createElement(template)': 'HTMLElement interfaces not implemented',
		'createElement(textarea)': 'HTMLElement interfaces not implemented',
		'createElement(th)': 'HTMLElement interfaces not implemented',
		'createElement(time)': 'HTMLElement interfaces not implemented',
		'createElement(title)': 'HTMLElement interfaces not implemented',
		'createElement(tr)': 'HTMLElement interfaces not implemented',
		'createElement(tt)': 'HTMLElement interfaces not implemented',
		'createElement(track)': 'HTMLElement interfaces not implemented',
		'createElement(u)': 'HTMLElement interfaces not implemented',
		'createElement(ul)': 'HTMLElement interfaces not implemented',
		'createElement(var)': 'HTMLElement interfaces not implemented',
		'createElement(video)': 'HTMLElement interfaces not implemented',
		'createElement(unknown)': 'HTMLElement interfaces not implemented',
		'createElement(wbr)': 'HTMLElement interfaces not implemented',
		'createElementNS HTML': 'HTMLElement interfaces not implemented',
		'node with children': 'HTMLElement interfaces not implemented',
		'Node with custom prototype': 'HTMLElement interfaces not implemented',
	},
	'dom/nodes/Node-cloneNode-document-with-doctype.html': 'DOMParser HTML parsing not implemented',
	'dom/nodes/Node-cloneNode-external-stylesheet-no-bc.sub.html':
		'innerHTML setter not implemented',
	'dom/nodes/Node-cloneNode-on-inactive-document-crash.html':
		'Automatic globals by element id not implemented',
	'dom/nodes/Node-cloneNode-svg.html': 'querySelector not implemented',
	'dom/nodes/Node-constants.html': {
		'Constants for createDocumentPosition on Node prototype object.':
			'Node#compareDocumentPosition not implemented',
		'Constants for createDocumentPosition on Element object.':
			'Node#compareDocumentPosition not implemented',
		'Constants for createDocumentPosition on Text object.':
			'Node#compareDocumentPosition not implemented',
	},
	'dom/nodes/node-creation-realm.html': 'iframe not supported',
	'dom/nodes/Node-isConnected.html': 'Node#isConnected not implemented',
	'dom/nodes/Node-isConnected-shadow-dom.html': 'Node#isConnected not implemented',
	'dom/nodes/Node-isEqualNode.html': 'Node#isEqualNode not implemented',
	'dom/nodes/Node-isEqualNode-xhtml.xhtml': 'Node#isEqualNode not implemented',
	'dom/nodes/Node-isSameNode.html': 'Node#isSameNode not implemented',
	'dom/nodes/node-realm-adoption-after-frame-removal.html': 'iframe not supported',
	'dom/nodes/node-realm-mixed-across-adoption.html': 'iframe not supported',
	'dom/nodes/node-realm-preserved-across-adoption.html': 'iframe not supported',
	'dom/nodes/node-realm-preserved-across-frameless-adoption.html': 'iframe not supported',
	'dom/nodes/NodeList-Iterable.html': 'NodeList not implemented',
	'dom/nodes/Node-nodeName.html': {
		'For Element nodes, nodeName should return the same as tagName.':
			'HTML tagName uppercasing not implemented',
	},
	'dom/nodes/Node-parentNode.html': 'Document load using iframe not implemented',
	'dom/nodes/Node-properties.html': 'id and className properties not implemented',
	'dom/nodes/Node-replaceChild.html': {
		'replaceChild should work in the presence of mutation events.':
			'Mutation events not implemented',
	},
	'dom/nodes/ParentNode-children.html': {
		'ParentNode.children should be a live collection':
			'Result is not live in this implementation',
	},
	'dom/nodes/ParentNode-querySelector-All.html': 'ParentNode#querySelectorAll not implemented',
	'dom/nodes/ParentNode-querySelector-case-insensitive.html':
		'ParentNode#querySelector not implemented',
	'dom/nodes/ParentNode-querySelector-escapes.html': 'ParentNode#querySelector not implemented',
	'dom/nodes/ParentNode-querySelector-scope.html': 'ParentNode#querySelector not implemented',
	'dom/nodes/ParentNode-querySelectorAll-removed-elements.html':
		'ParentNode#querySelectorAll not implemented',
	'dom/nodes/ParentNode-querySelectors-exclusive.html':
		'ParentNode#querySelector* not implemented',
	'dom/nodes/ParentNode-querySelectors-namespaces.html':
		'ParentNode#querySelector* not implemented',
	'dom/nodes/ParentNode-querySelectors-space-and-dash-attribute-value.html':
		'ParentNode#querySelector* not implemented',
	'dom/nodes/post-connection-steps-shadow-tree.html': 'Shadow DOM not implemented',
	'dom/nodes/processing-instruction-attributes-clone-and-range.html':
		'ProcessingInstruction attributes of the DOM standard (2025) not implemented',
	'dom/nodes/processing-instruction-attributes-greater-than.html':
		'ProcessingInstruction attributes of the DOM standard (2025) not implemented',
	'dom/nodes/processing-instruction-attributes.html':
		'ProcessingInstruction attributes of the DOM standard (2025) not implemented',
	'dom/nodes/ProcessingInstruction-escapes-1.xhtml':
		'ProcessingInstruction#sheet (CSSOM) not implemented',
	'dom/nodes/query-target-in-load-event.html': 'ParentNode#querySelector not implemented',
	'dom/nodes/remove-and-adopt-thcrash.html': 'Automatic globals by element id not implemented',
	'dom/nodes/remove-from-shadow-host-and-adopt-into-iframe.html': 'Shadow DOM not implemented',
	'dom/nodes/remove-next-sibling-during-replace-with.html': 'innerHTML setter not implemented',
	'dom/nodes/remove-unscopable.html': 'Symbol.unscopables not implemented',
	'dom/nodes/rootNode.html': 'Node#getRootNode not implemented',
	'dom/nodes/svg-template-querySelector.html': 'innerHTML setter not implemented',
	'dom/nodes/Text-constructor.html': 'ownerDocument does not match document used in test runner',
	'dom/observable': 'Observable not implemented',
	'dom/ranges/crashtests/Range-setEnd-to-node-removed-by-extractContents.html':
		'Events not implemented',
	'dom/ranges/Range-cloneContents-around-shadow.html': 'Shadow DOM not implemented',
	'dom/ranges/Range-cloneContents-around-shadow.tentative.html': 'Shadow DOM not implemented',
	'dom/ranges/Range-cloneContents-in-ShadowRoot.html': 'Shadow DOM not implemented',
	'dom/ranges/Range-cloneContents.html': 'iframe not supported',
	'dom/ranges/Range-compareBoundaryPoints-crash.html': 'Selection (getSelection) not implemented',
	'dom/ranges/Range-compareBoundaryPoints.html': [
		[
			/, how (?!(?:0|1|2|3)$).*$/,
			'WebIDL conversion of the comparison type (unsigned short) not implemented',
		],
	],
	'dom/ranges/Range-constructor.html':
		'ownerDocument does not match document used in test runner',
	'dom/ranges/Range-deleteContents-around-shadow.html': 'Shadow DOM not implemented',
	'dom/ranges/Range-deleteContents-around-shadow.tentative.html': 'Shadow DOM not implemented',
	'dom/ranges/Range-deleteContents-in-ShadowRoot.html': 'Shadow DOM not implemented',
	'dom/ranges/Range-deleteContents.html': 'iframe not supported',
	'dom/ranges/Range-expand-shadow.tentative.html': 'Shadow DOM not implemented',
	'dom/ranges/Range-extractContents-around-shadow.html': 'Shadow DOM not implemented',
	'dom/ranges/Range-extractContents-around-shadow.tentative.html': 'Shadow DOM not implemented',
	'dom/ranges/Range-extractContents-dynamic-end.html': 'iframe not supported',
	'dom/ranges/Range-extractContents-in-ShadowRoot.html': 'Shadow DOM not implemented',
	'dom/ranges/Range-extractContents.html': 'iframe not supported',
	'dom/ranges/Range-in-shadow-after-the-shadow-removed.html': 'Shadow DOM not implemented',
	'dom/ranges/Range-insertNode.html': 'iframe not supported',
	'dom/ranges/Range-intersectsNode-shadow.html': 'Shadow DOM not implemented',
	'dom/ranges/Range-mutations-appendChild.html': [
		[/, with selected /, 'Selection (getSelection) not implemented'],
	],
	'dom/ranges/Range-mutations-appendData.html': [
		[/, with selected /, 'Selection (getSelection) not implemented'],
	],
	'dom/ranges/Range-mutations-dataChange.html': [
		[/, with selected /, 'Selection (getSelection) not implemented'],
	],
	'dom/ranges/Range-mutations-deleteData.html': [
		[/, with selected /, 'Selection (getSelection) not implemented'],
	],
	'dom/ranges/Range-mutations-insertBefore.html': [
		[/, with selected /, 'Selection (getSelection) not implemented'],
	],
	'dom/ranges/Range-mutations-insertData.html': [
		[/, with selected /, 'Selection (getSelection) not implemented'],
	],
	'dom/ranges/Range-mutations-removeChild.html': [
		[/, with selected /, 'Selection (getSelection) not implemented'],
	],
	'dom/ranges/Range-mutations-replaceChild.html': [
		[/, with selected /, 'Selection (getSelection) not implemented'],
	],
	'dom/ranges/Range-mutations-replaceData.html': [
		[/, with selected /, 'Selection (getSelection) not implemented'],
	],
	'dom/ranges/Range-mutations-splitText.html': [
		[/, with selected /, 'Selection (getSelection) not implemented'],
	],
	'dom/ranges/Range-surroundContents.html': 'iframe not supported',
	'dom/ranges/StaticRange-constructor.html': {
		'Throw on missing or invalid arguments': 'WebIDL dictionary conversion not implemented',
	},
	'dom/ranges/tentative': 'OpaqueRange (tentative) not implemented',
	'dom/slot-recalc.html': 'Shadow DOM not implemented',
	'dom/traversal': 'NodeIterator and TreeWalker not implemented',
	'dom/historical.html': 'WebIDL parsing not implemented',
	'dom/interface-objects.html': 'window not implemented',
	'dom/window-extends-event-target.html': 'window not implemented',
	'dom/nodes/DOMImplementation-createDocumentType.html': {
		'createDocumentType("", "", "") should work':
			'Looser name validation of the DOM standard (2025) not implemented',
		'createDocumentType("1foo", "", "") should work':
			'Looser name validation of the DOM standard (2025) not implemented',
		'createDocumentType("@foo", "", "") should work':
			'Looser name validation of the DOM standard (2025) not implemented',
		'createDocumentType("foo@", "", "") should work':
			'Looser name validation of the DOM standard (2025) not implemented',
		'createDocumentType("f@oo", "", "") should work':
			'Looser name validation of the DOM standard (2025) not implemented',
		'createDocumentType("edi:{", "", "") should work':
			'Looser name validation of the DOM standard (2025) not implemented',
		'createDocumentType("edi:}", "", "") should work':
			'Looser name validation of the DOM standard (2025) not implemented',
		'createDocumentType("edi:~", "", "") should work':
			'Looser name validation of the DOM standard (2025) not implemented',
		'createDocumentType("edi:\'", "", "") should work':
			'Looser name validation of the DOM standard (2025) not implemented',
		'createDocumentType("edi:!", "", "") should work':
			'Looser name validation of the DOM standard (2025) not implemented',
		'createDocumentType("edi:@", "", "") should work':
			'Looser name validation of the DOM standard (2025) not implemented',
		'createDocumentType("edi:#", "", "") should work':
			'Looser name validation of the DOM standard (2025) not implemented',
		'createDocumentType("edi:$", "", "") should work':
			'Looser name validation of the DOM standard (2025) not implemented',
		'createDocumentType("edi:%", "", "") should work':
			'Looser name validation of the DOM standard (2025) not implemented',
		'createDocumentType("edi:^", "", "") should work':
			'Looser name validation of the DOM standard (2025) not implemented',
		'createDocumentType("edi:&", "", "") should work':
			'Looser name validation of the DOM standard (2025) not implemented',
		'createDocumentType("edi:*", "", "") should work':
			'Looser name validation of the DOM standard (2025) not implemented',
		'createDocumentType("edi:(", "", "") should work':
			'Looser name validation of the DOM standard (2025) not implemented',
		'createDocumentType("edi:)", "", "") should work':
			'Looser name validation of the DOM standard (2025) not implemented',
		'createDocumentType("edi:+", "", "") should work':
			'Looser name validation of the DOM standard (2025) not implemented',
		'createDocumentType("edi:=", "", "") should work':
			'Looser name validation of the DOM standard (2025) not implemented',
		'createDocumentType("edi:[", "", "") should work':
			'Looser name validation of the DOM standard (2025) not implemented',
		'createDocumentType("edi:]", "", "") should work':
			'Looser name validation of the DOM standard (2025) not implemented',
		'createDocumentType("edi:\\\\", "", "") should work':
			'Looser name validation of the DOM standard (2025) not implemented',
		'createDocumentType("edi:/", "", "") should work':
			'Looser name validation of the DOM standard (2025) not implemented',
		'createDocumentType("edi:;", "", "") should work':
			'Looser name validation of the DOM standard (2025) not implemented',
		'createDocumentType("edi:`", "", "") should work':
			'Looser name validation of the DOM standard (2025) not implemented',
		'createDocumentType("edi:<", "", "") should work':
			'Looser name validation of the DOM standard (2025) not implemented',
		'createDocumentType("edi:,", "", "") should work':
			'Looser name validation of the DOM standard (2025) not implemented',
		'createDocumentType("edi:\\"", "", "") should work':
			'Looser name validation of the DOM standard (2025) not implemented',
		'createDocumentType("{", "", "") should work':
			'Looser name validation of the DOM standard (2025) not implemented',
		'createDocumentType("}", "", "") should work':
			'Looser name validation of the DOM standard (2025) not implemented',
		'createDocumentType("\'", "", "") should work':
			'Looser name validation of the DOM standard (2025) not implemented',
		'createDocumentType("~", "", "") should work':
			'Looser name validation of the DOM standard (2025) not implemented',
		'createDocumentType("`", "", "") should work':
			'Looser name validation of the DOM standard (2025) not implemented',
		'createDocumentType("@", "", "") should work':
			'Looser name validation of the DOM standard (2025) not implemented',
		'createDocumentType("#", "", "") should work':
			'Looser name validation of the DOM standard (2025) not implemented',
		'createDocumentType("$", "", "") should work':
			'Looser name validation of the DOM standard (2025) not implemented',
		'createDocumentType("%", "", "") should work':
			'Looser name validation of the DOM standard (2025) not implemented',
		'createDocumentType("^", "", "") should work':
			'Looser name validation of the DOM standard (2025) not implemented',
		'createDocumentType("&", "", "") should work':
			'Looser name validation of the DOM standard (2025) not implemented',
		'createDocumentType("*", "", "") should work':
			'Looser name validation of the DOM standard (2025) not implemented',
		'createDocumentType("(", "", "") should work':
			'Looser name validation of the DOM standard (2025) not implemented',
		'createDocumentType(")", "", "") should work':
			'Looser name validation of the DOM standard (2025) not implemented',
		'createDocumentType(":foo", "", "") should work':
			'Looser name validation of the DOM standard (2025) not implemented',
		'createDocumentType("foo:", "", "") should work':
			'Looser name validation of the DOM standard (2025) not implemented',
		'createDocumentType("prefix::local", "", "") should work':
			'Looser name validation of the DOM standard (2025) not implemented',
	},
	'dom/nodes/Element-matches-active-pseudo-class.html': {
		'Regular div should not match :active by default': 'Element#matches not implemented',
		'Button should not match :active by default': 'Element#matches not implemented',
		'Link should not match :active by default': 'Element#matches not implemented',
	},
	'dom/nodes/Element-setAttributeNodeNS.html': {
		'Replacing an attribute prefix preserves name lookup order with namespacedFirst=false':
			'Element#id not implemented',
		'Replacing an attribute prefix preserves name lookup order with namespacedFirst=true':
			'Element#id not implemented',
	},
	'dom/nodes/Node-mutation-adoptNode.html': {
		"Adopting an element into a different document update's the element's owner doc as well as the owner docs of it's attributes":
			'Element#id not implemented',
	},
	'dom/nodes/NodeList-static-length-getter-tampered-1.html':
		'ParentNode#querySelector* not implemented',
	'dom/nodes/NodeList-static-length-getter-tampered-2.html':
		'ParentNode#querySelector* not implemented',
	'dom/nodes/NodeList-static-length-getter-tampered-3.html':
		'ParentNode#querySelector* not implemented',
	'dom/nodes/NodeList-static-length-getter-tampered-indexOf-1.html':
		'ParentNode#querySelector* not implemented',
	'dom/nodes/NodeList-static-length-getter-tampered-indexOf-2.html':
		'ParentNode#querySelector* not implemented',
	'dom/nodes/NodeList-static-length-getter-tampered-indexOf-3.html':
		'ParentNode#querySelector* not implemented',
	'dom/nodes/ParentNode-properties.html': {
		'Document.children': 'HTML tagName uppercasing not implemented',
		'Element.children': 'HTML tagName uppercasing not implemented',
		'DocumentFragment.children': 'HTML tagName uppercasing not implemented',
		'Document.firstElementChild': 'HTML tagName uppercasing not implemented',
		'Element.firstElementChild': 'HTML tagName uppercasing not implemented',
		'DocumentFragment.firstElementChild': 'HTML tagName uppercasing not implemented',
		'Document.lastElementChild': 'HTML tagName uppercasing not implemented',
		'Element.lastElementChild': 'HTML tagName uppercasing not implemented',
		'DocumentFragment.lastElementChild': 'HTML tagName uppercasing not implemented',
	},
	'dom/nodes/ParentNode-querySelector-All-comma-selector.html':
		'ParentNode#querySelector* not implemented',
	'dom/nodes/ParentNode-querySelector-All-multiple-not.html':
		'ParentNode#querySelector* not implemented',
	'dom/nodes/ParentNode-querySelector-All-scope.html':
		'ParentNode#querySelector* not implemented',
	'dom/nodes/ParentNode-querySelector-argument-stringification.html':
		'ParentNode#querySelector* not implemented',
	'dom/nodes/ParentNode-querySelector-attribute-change.html':
		'ParentNode#querySelector* not implemented',
	'dom/nodes/ParentNode-querySelector-basic-has.html':
		'ParentNode#querySelector* not implemented',
	'dom/nodes/ParentNode-querySelector-class-change.html':
		'ParentNode#querySelector* not implemented',
	'dom/nodes/ParentNode-querySelector-dupe-id.html': 'ParentNode#querySelector* not implemented',
	'dom/nodes/ParentNode-querySelector-empty-attribute-value.html':
		'ParentNode#querySelector* not implemented',
	'dom/nodes/ParentNode-querySelector-external-siblings.html':
		'ParentNode#querySelector* not implemented',
	'dom/nodes/ParentNode-querySelector-host-pseudo-class.html':
		'ParentNode#querySelector* not implemented',
	'dom/nodes/ParentNode-querySelector-hyphen-prefix.html':
		'ParentNode#querySelector* not implemented',
	'dom/nodes/ParentNode-querySelector-innerHTML.html':
		'ParentNode#querySelector* not implemented',
	'dom/nodes/ParentNode-querySelector-invalid-comment-like.html':
		'ParentNode#querySelector* not implemented',
	'dom/nodes/ParentNode-querySelector-is-nested-pseudo-class.html':
		'ParentNode#querySelector* not implemented',
	'dom/nodes/ParentNode-querySelector-last-child-combinator.html':
		'ParentNode#querySelector* not implemented',
	'dom/nodes/ParentNode-querySelector-matches.html': 'ParentNode#querySelector* not implemented',
	'dom/nodes/ParentNode-querySelector-multiple-attributes-xml.xhtml':
		'ParentNode#querySelector* not implemented',
	'dom/nodes/ParentNode-querySelector-namespace-tagname-attribute.html': {
		'match selector without prefix': 'ParentNode#querySelector* not implemented',
		'match namespace selector with universal prefix':
			'ParentNode#querySelector* not implemented',
		'throws on specified namespace selector': 'ParentNode#querySelector* not implemented',
		'match namespace attriubte selector with universal prefix':
			'ParentNode#querySelector* not implemented',
		'throws on specified namespace attriubte selector':
			'ParentNode#querySelector* not implemented',
	},
	'dom/nodes/ParentNode-querySelector-nested-nth-child.html':
		'ParentNode#querySelector* not implemented',
	'dom/nodes/ParentNode-querySelector-nested.html': 'ParentNode#querySelector* not implemented',
	'dom/nodes/ParentNode-querySelector-nth-of-type-complex.html':
		'ParentNode#querySelector* not implemented',
	'dom/nodes/ParentNode-querySelector-orphan-scope.html':
		'ParentNode#querySelector* not implemented',
	'dom/nodes/ParentNode-querySelector-parent-context.html':
		'ParentNode#querySelector* not implemented',
	'dom/nodes/ParentNode-querySelector-scope-numeric-id.xhtml':
		'ParentNode#querySelector* not implemented',
	'dom/nodes/ParentNode-querySelector-shadowroot-nth-child.html':
		'ParentNode#querySelector* not implemented',
	'dom/nodes/ParentNode-querySelector-svg-not-root.html':
		'ParentNode#querySelector* not implemented',
	'dom/nodes/ParentNode-querySelector-tag-case.html': {
		'The same element should be found with both lowercase and uppercase div selectors':
			'ParentNode#querySelector* not implemented',
		'The same paragraph should be found with both lowercase and uppercase p selectors':
			'ParentNode#querySelector* not implemented',
		'Mixed case selectors should work correctly': 'ParentNode#querySelector* not implemented',
		'Tag name case-insensitivity with child combinator (>) dynamically created':
			'ParentNode#querySelector* not implemented',
		'Case-insensitivity with non-standard tag names':
			'ParentNode#querySelector* not implemented',
	},
	'dom/nodes/ParentNode-querySelector-underscore-local-name.xhtml':
		'ParentNode#querySelector* not implemented',
	'dom/nodes/ParentNode-querySelectorAll-case-insensitive-attribute-flag.html':
		'ParentNode#querySelector* not implemented',
	'dom/nodes/ParentNode-querySelectorAll-namespace.html':
		'ParentNode#querySelector* not implemented',
	'dom/nodes/ParentNode-querySelectorAll-nested-not-has.html':
		'ParentNode#querySelector* not implemented',
	'dom/nodes/ParentNode-querySelectorAll-not-descendant.html':
		'ParentNode#querySelector* not implemented',
	'dom/nodes/ParentNode-querySelectorAll-scope-change.html':
		'ParentNode#querySelector* not implemented',
	'dom/nodes/ParentNode-querySelectorAll-scope-colon-id-class.html':
		'ParentNode#querySelector* not implemented',
	'dom/nodes/ParentNode-querySelectorAll-svg-append.html':
		'ParentNode#querySelector* not implemented',
	'dom/nodes/ParentNode-querySelectorAll-svg-class.html':
		'ParentNode#querySelector* not implemented',
	'dom/nodes/insertion-removing-steps/Node-append-form-and-script-from-fragment.html':
		'HTML insertion steps (running scripts, styles, forms) not implemented',
	'dom/nodes/insertion-removing-steps/Node-append-meta-referrer-and-script-from-fragment.html':
		'HTML insertion steps (running scripts, styles, forms) not implemented',
	'dom/nodes/insertion-removing-steps/Node-appendChild-script-and-button-from-div.html':
		'HTML insertion steps (running scripts, styles, forms) not implemented',
	'dom/nodes/insertion-removing-steps/Node-appendChild-script-and-custom-from-fragment.html':
		'HTML insertion steps (running scripts, styles, forms) not implemented',
	'dom/nodes/insertion-removing-steps/Node-appendChild-script-and-default-style-meta-from-fragment.html':
		'HTML insertion steps (running scripts, styles, forms) not implemented',
	'dom/nodes/insertion-removing-steps/Node-appendChild-script-and-div-from-fragment.html':
		'HTML insertion steps (running scripts, styles, forms) not implemented',
	'dom/nodes/insertion-removing-steps/Node-appendChild-script-and-iframe.html':
		'HTML insertion steps (running scripts, styles, forms) not implemented',
	'dom/nodes/insertion-removing-steps/Node-appendChild-script-and-source-from-fragment.html':
		'HTML insertion steps (running scripts, styles, forms) not implemented',
	'dom/nodes/insertion-removing-steps/Node-appendChild-script-and-style.html':
		'HTML insertion steps (running scripts, styles, forms) not implemented',
	'dom/nodes/insertion-removing-steps/Node-appendChild-script-in-script.html':
		'HTML insertion steps (running scripts, styles, forms) not implemented',
	'dom/nodes/insertion-removing-steps/Node-appendChild-script-with-mutation-observer-takeRecords.html':
		'HTML insertion steps (running scripts, styles, forms) not implemented',
	'dom/nodes/insertion-removing-steps/Node-appendChild-text-and-script-in-style.html':
		'HTML insertion steps (running scripts, styles, forms) not implemented',
	'dom/nodes/insertion-removing-steps/Node-appendChild-text-in-script.html':
		'HTML insertion steps (running scripts, styles, forms) not implemented',
	'dom/nodes/insertion-removing-steps/Node-appendChild-three-scripts-from-fragment.html':
		'HTML insertion steps (running scripts, styles, forms) not implemented',
	'dom/nodes/insertion-removing-steps/Node-appendChild-three-scripts.html':
		'HTML insertion steps (running scripts, styles, forms) not implemented',
	'dom/nodes/insertion-removing-steps/frame-post-connection-steps.html':
		'HTML insertion steps (running scripts, styles, forms) not implemented',
	'dom/nodes/querySelector-empty-id.html': 'ParentNode#querySelector* not implemented',
	'dom/nodes/querySelector-id-nth-child.html': 'ParentNode#querySelector* not implemented',
	'dom/nodes/querySelector-mixed-case.html': 'ParentNode#querySelector* not implemented',
	'dom/nodes/DOMImplementation-createDocument-no-browsing-context.html': {
		'new DOMImplementation() throws':
			'DOMImplementation can be constructed in this implementation',
		'createDocument: defaultView is null': 'Document#defaultView not implemented',
		'createHTMLDocument: defaultView is null': 'Document#defaultView not implemented',
		'createHTMLDocument: proxied event handlers on body are null without a window':
			'HTML event handler attributes not implemented',
		'createHTMLDocument: iframe should not load in a document without a browsing context':
			'iframe not supported',
	},
	'dom/nodes/ParentNode-replaceChildren.html': {
		'There should be a MutationRecord for the node removed from another parent node.':
			'innerHTML setter not implemented',
		'There should be MutationRecords for the nodes removed from another parent node.':
			'innerHTML setter not implemented',
	},
	'dom/xpath-evaluation-detached-nodes.html': 'XPath not implemented',
	'dom/xpath-result-single-node-value-nullable.html': 'XPath not implemented',
};

export default blocklist;
