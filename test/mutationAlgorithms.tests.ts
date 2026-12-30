import * as slimdom from '../src/index';

describe('DOM mutations', () => {
	let document: slimdom.Document;
	beforeEach(() => {
		document = new slimdom.Document();
	});

	describe('Node#appendChild / Node#insertBefore', () => {
		it('throws if inserting a node below one that can not have children', () => {
			const text = document.createTextNode('test');
			const comment = document.createComment('test');
			const pi = document.createProcessingInstruction('test', 'test');
			expect(() => text.appendChild(comment)).toThrow('HierarchyRequestError');
			expect(() => comment.appendChild(pi)).toThrow('HierarchyRequestError');
			expect(() => pi.appendChild(text)).toThrow('HierarchyRequestError');
		});

		it('throws if inserting a node below one of its descendants', () => {
			const descendant = document
				.appendChild(document.createElement('ancestor'))
				.appendChild(document.createElement('middle'))
				.appendChild(document.createElement('descendant'));
			expect(() => descendant.appendChild(document.documentElement!)).toThrow(
				'HierarchyRequestError'
			);
		});

		it('throws if the reference node is not a child of the parent', () => {
			const parent = document.createElement('parent');
			const notChild = document.createElement('notChild');
			const text = document.createTextNode('test');
			expect(() => parent.insertBefore(text, notChild)).toThrow('NotFoundError');
		});

		it('throws if inserting a node that can not be a child', () => {
			const attr = document.createAttribute('test');
			const doc = new slimdom.Document();
			const element = document.createElement('test');
			expect(() => element.appendChild(attr)).toThrow('HierarchyRequestError');
			expect(() => element.appendChild(doc)).toThrow('HierarchyRequestError');
		});

		it('throws if inserting a text node directly under the document', () => {
			const text = document.createTextNode('test');
			expect(() => document.appendChild(text)).toThrow('HierarchyRequestError');
		});

		it('throws if inserting a CDATA section directly under the document', () => {
			const cdata = document.createCDATASection('test');
			expect(() => document.appendChild(cdata)).toThrow('HierarchyRequestError');
		});

		it('throws if inserting a doctype under something other than a document', () => {
			const doctype = document.implementation.createDocumentType('html', '', '');
			const fragment = document.createDocumentFragment();
			expect(() => fragment.appendChild(doctype)).toThrow('HierarchyRequestError');
		});

		it('throws if inserting a fragment would add a text node under a document', () => {
			const fragment = document.createDocumentFragment();
			fragment.appendChild(document.createTextNode('test'));
			expect(() => document.appendChild(fragment)).toThrow('HierarchyRequestError');
		});

		it('throws if inserting a fragment would add a CDATA section under a document', () => {
			const fragment = document.createDocumentFragment();
			fragment.appendChild(document.createCDATASection('test'));
			expect(() => document.appendChild(fragment)).toThrow('HierarchyRequestError');
		});

		it('throws if inserting a fragment would add multiple document elements', () => {
			const fragment = document.createDocumentFragment();
			fragment.appendChild(document.createElement('child1'));
			fragment.appendChild(document.createElement('child2'));
			expect(() => document.appendChild(fragment)).toThrow('HierarchyRequestError');
		});

		it('throws if inserting a fragment would add another document element', () => {
			const fragment = document.createDocumentFragment();
			document.appendChild(document.createElement('child1'));
			fragment.appendChild(document.createElement('child2'));
			expect(() => document.appendChild(fragment)).toThrow('HierarchyRequestError');
		});

		it('throws if inserting a fragment would add a document element before the doctype', () => {
			const fragment = document.createDocumentFragment();
			fragment.appendChild(document.createElement('child1'));
			const doctype = document.appendChild(
				document.implementation.createDocumentType('html', '', '')
			);
			expect(() => document.insertBefore(fragment, doctype)).toThrow('HierarchyRequestError');
			const comment = document.insertBefore(document.createComment('test'), doctype);
			expect(() => document.insertBefore(fragment, comment)).toThrow('HierarchyRequestError');
		});

		it('allows inserting a document element using a fragment', () => {
			const fragment = document.createDocumentFragment();
			const child = fragment.appendChild(document.createElement('child1'));
			const doctype = document.appendChild(
				document.implementation.createDocumentType('html', '', '')
			);
			document.appendChild(fragment);
			expect(document.documentElement).toBe(child);
		});

		it('throws if inserting a document element before the doctype', () => {
			const element = document.createElement('test');
			const doctype = document.appendChild(
				document.implementation.createDocumentType('html', '', '')
			);
			expect(() => document.insertBefore(element, doctype)).toThrow('HierarchyRequestError');
			const comment = document.insertBefore(document.createComment('test'), doctype);
			expect(() => document.insertBefore(element, comment)).toThrow('HierarchyRequestError');
		});

		it('throws if inserting a second doctype', () => {
			const htmlDocument = document.implementation.createHTMLDocument('test');
			const doctype = document.implementation.createDocumentType('test', '', '');
			expect(() => htmlDocument.appendChild(doctype)).toThrow('HierarchyRequestError');
		});

		it('throws if inserting a doctype after the document element', () => {
			const element = document.appendChild(document.createElement('test'));
			const doctype = document.implementation.createDocumentType('html', '', '');
			expect(() => document.appendChild(doctype)).toThrow('HierarchyRequestError');
		});

		it('correctly handles inserting a node before itself', () => {
			const parent = document.appendChild(document.createElement('parent'));
			const element = parent.appendChild(document.createElement('child'));
			parent.insertBefore(element, element);
			expect(parent.firstElementChild).toBe(element);
			expect(element.nextElementSibling).toBe(null);
			expect(element.previousElementSibling).toBe(null);
		});

		it('throws if inserting the document element before itself', () => {
			const element = document.appendChild(document.createElement('test'));
			expect(() => document.insertBefore(element, element)).toThrow('HierarchyRequestError');
		});

		it('adopts the children of a fragment from another document, but not the fragment', () => {
			const otherDocument = new slimdom.Document();
			const fragment = otherDocument.createDocumentFragment();
			const child = fragment.appendChild(otherDocument.createElement('child'));
			const parent = document.createElement('parent');
			parent.appendChild(fragment);
			expect(parent.firstChild).toBe(child);
			expect(child.ownerDocument).toBe(document);
			expect(fragment.ownerDocument).toBe(otherDocument);
		});

		describe('effect on ranges', () => {
			let range: slimdom.Range;
			beforeEach(() => {
				range = document.createRange();
			});

			it('updates ranges after the insertion point', () => {
				const parent = document.createElement('parent');
				const child = parent.appendChild(document.createComment('test'));
				range.setStartAfter(child);
				range.collapse(true);
				expect(range.startContainer).toBe(parent);
				expect(range.startOffset).toBe(1);
				parent.insertBefore(document.createTextNode('test'), child);
				expect(range.startContainer).toBe(parent);
				expect(range.startOffset).toBe(2);
			});

			it('updates ranges as if a node is removed before it is inserted', () => {
				const parent = document.createElement('parent');
				parent.appendChild(document.createElement('a'));
				const b = parent.appendChild(document.createElement('b'));
				const c = parent.appendChild(document.createElement('c'));
				range.setStart(parent, 2);
				range.collapse(true);
				parent.insertBefore(c, b);
				expect(range.startContainer).toBe(parent);
				expect(range.startOffset).toBe(3);
			});
		});
	});

	describe('replaceChild', () => {
		it('throws if replacing under a non-parent node', () => {
			const doctype = document.implementation.createDocumentType('html', '', '');
			expect(() => doctype.replaceChild(doctype, doctype)).toThrow('HierarchyRequestError');
		});

		it('throws if inserting a node below one of its descendants', () => {
			const descendant = document
				.appendChild(document.createElement('ancestor'))
				.appendChild(document.createElement('middle'))
				.appendChild(document.createElement('descendant'));
			const pi = descendant.appendChild(
				document.createProcessingInstruction('target', 'test')
			);
			expect(() => descendant.replaceChild(document.documentElement!, pi)).toThrow(
				'HierarchyRequestError'
			);
		});

		it('throws if replacing a node that is not a child of the parent', () => {
			const parent = document.createElement('parent');
			const notChild = document.createElement('notChild');
			const text = document.createTextNode('test');
			expect(() => parent.replaceChild(text, notChild)).toThrow('NotFoundError');
		});

		it('throws if inserting a node that can not be a child', () => {
			const parent = document.createElement('parent');
			const oldChild = parent.appendChild(document.createComment(''));
			const attr = document.createAttribute('test');
			const doc = new slimdom.Document();
			expect(() => parent.replaceChild(attr, oldChild)).toThrow('HierarchyRequestError');
			expect(() => parent.replaceChild(doc, oldChild)).toThrow('HierarchyRequestError');
		});

		it('throws if inserting a text node directly under the document', () => {
			const text = document.createTextNode('test');
			const oldChild = document.appendChild(document.createComment(''));
			expect(() => document.replaceChild(text, oldChild)).toThrow('HierarchyRequestError');
		});

		it('throws if inserting a CDATA section directly under the document', () => {
			const cdata = document.createCDATASection('test');
			const oldChild = document.appendChild(document.createComment(''));
			expect(() => document.replaceChild(cdata, oldChild)).toThrow('HierarchyRequestError');
		});

		it('throws if inserting a doctype under something other than a document', () => {
			const doctype = document.implementation.createDocumentType('html', '', '');
			const fragment = document.createDocumentFragment();
			const oldChild = fragment.appendChild(document.createComment(''));
			expect(() => fragment.replaceChild(doctype, oldChild)).toThrow('HierarchyRequestError');
		});

		it('throws if inserting a fragment would add a text node under a document', () => {
			const oldChild = document.appendChild(document.createComment(''));
			const fragment = document.createDocumentFragment();
			fragment.appendChild(document.createTextNode('test'));
			expect(() => document.replaceChild(fragment, oldChild)).toThrow(
				'HierarchyRequestError'
			);
		});

		it('throws if inserting a fragment would add a CDATA section under a document', () => {
			const oldChild = document.appendChild(document.createComment(''));
			const fragment = document.createDocumentFragment();
			fragment.appendChild(document.createCDATASection('test'));
			expect(() => document.replaceChild(fragment, oldChild)).toThrow(
				'HierarchyRequestError'
			);
		});

		it('throws if inserting a fragment would add multiple document elements', () => {
			const oldChild = document.appendChild(document.createComment(''));
			const fragment = document.createDocumentFragment();
			fragment.appendChild(document.createElement('child1'));
			fragment.appendChild(document.createElement('child2'));
			expect(() => document.replaceChild(fragment, oldChild)).toThrow(
				'HierarchyRequestError'
			);
		});

		it('throws if inserting a fragment would add another document element', () => {
			const oldChild = document.appendChild(document.createComment(''));
			const fragment = document.createDocumentFragment();
			document.appendChild(document.createElement('child1'));
			fragment.appendChild(document.createElement('child2'));
			expect(() => document.replaceChild(fragment, oldChild)).toThrow(
				'HierarchyRequestError'
			);
		});

		it('throws if inserting a fragment would add a document element before the doctype', () => {
			const oldChild = document.appendChild(document.createComment(''));
			const fragment = document.createDocumentFragment();
			fragment.appendChild(document.createElement('child1'));
			const doctype = document.appendChild(
				document.implementation.createDocumentType('html', '', '')
			);
			expect(() => document.replaceChild(fragment, oldChild)).toThrow(
				'HierarchyRequestError'
			);
		});

		it('allows inserting a document element using a fragment', () => {
			const fragment = document.createDocumentFragment();
			const child = fragment.appendChild(document.createElement('child1'));
			const doctype = document.appendChild(
				document.implementation.createDocumentType('html', '', '')
			);
			const oldChild = document.appendChild(document.createComment(''));
			document.replaceChild(fragment, oldChild);
			expect(document.documentElement).toBe(child);
		});

		it('throws if inserting a document element before the doctype', () => {
			const element = document.createElement('test');
			const oldChild = document.appendChild(document.createComment(''));
			const doctype = document.appendChild(
				document.implementation.createDocumentType('html', '', '')
			);
			expect(() => document.replaceChild(element, oldChild)).toThrow('HierarchyRequestError');
		});

		it('throws if inserting a second doctype', () => {
			const htmlDocument = document.implementation.createHTMLDocument('test');
			const doctype = document.implementation.createDocumentType('test', '', '');
			const oldChild = htmlDocument.appendChild(document.createComment(''));
			expect(() => htmlDocument.replaceChild(doctype, oldChild)).toThrow(
				'HierarchyRequestError'
			);
		});

		it('throws if inserting a doctype after the document element', () => {
			const element = document.appendChild(document.createElement('test'));
			const oldChild = document.appendChild(document.createComment(''));
			const doctype = document.implementation.createDocumentType('html', '', '');
			expect(() => document.replaceChild(doctype, oldChild)).toThrow('HierarchyRequestError');
		});

		it('allows insert a doctype', () => {
			const oldChild = document.appendChild(document.createComment(''));
			const doctype = document.implementation.createDocumentType('html', '', '');
			document.replaceChild(doctype, oldChild);
			expect(document.doctype).toBe(doctype);
		});

		it('allows replacing the doctype with a document element', () => {
			const doctype = document.appendChild(
				document.implementation.createDocumentType('html', '', '')
			);
			const comment = document.appendChild(document.createComment(''));
			const element = document.createElement('test');
			document.replaceChild(element, doctype);
			expect(document.childNodes).toEqual([element, comment]);
			expect(document.doctype).toBe(null);
		});

		it('allows replacing the document element with a doctype', () => {
			const comment = document.appendChild(document.createComment(''));
			const element = document.appendChild(document.createElement('test'));
			const doctype = document.implementation.createDocumentType('html', '', '');
			document.replaceChild(doctype, element);
			expect(document.childNodes).toEqual([comment, doctype]);
			expect(document.documentElement).toBe(null);
		});

		it('throws if replacing the doctype with an element while there is a document element', () => {
			const doctype = document.appendChild(
				document.implementation.createDocumentType('html', '', '')
			);
			const element = document.appendChild(document.createElement('test'));
			expect(() => document.replaceChild(document.createElement('other'), doctype)).toThrow(
				'HierarchyRequestError'
			);
			expect(document.childNodes).toEqual([doctype, element]);
		});

		it('correctly handles replacing a node with itself', () => {
			const parent = document.appendChild(document.createElement('parent'));
			const element = parent.appendChild(document.createElement('child'));
			parent.replaceChild(element, element);
			expect(parent.firstElementChild).toBe(element);
			expect(element.nextElementSibling).toBe(null);
			expect(element.previousElementSibling).toBe(null);
		});

		it('correctly handles replacing a node with its next sibling', () => {
			const parent = document.appendChild(document.createElement('parent'));
			const element1 = parent.appendChild(document.createElement('child'));
			const element2 = parent.appendChild(document.createElement('child'));
			parent.replaceChild(element2, element1);
			expect(parent.firstElementChild).toBe(element2);
			expect(element2.nextElementSibling).toBe(null);
			expect(element2.previousElementSibling).toBe(null);
		});
	});

	describe('removeChild', () => {
		it('throws if the child is not a child of the parent', () => {
			const element = document.createElement('element');
			expect(() => document.removeChild(element)).toThrow('NotFoundError');
		});

		describe('effect on ranges', () => {
			let range: slimdom.Range;
			beforeEach(() => {
				range = document.createRange();
			});

			it('updates ranges after the deletion point', () => {
				const parent = document.createElement('parent');
				const child = parent.appendChild(document.createComment('test'));
				parent.appendChild(document.createTextNode('test'));
				range.setStartAfter(parent.lastChild!);
				range.collapse(true);
				expect(range.startContainer).toBe(parent);
				expect(range.startOffset).toBe(2);
				parent.removeChild(child);
				expect(range.startContainer).toBe(parent);
				expect(range.startOffset).toBe(1);
			});
		});
	});

	describe('ParentNode#moveBefore', () => {
		let parent: slimdom.Element;
		let a: slimdom.Element;
		let b: slimdom.Element;
		let c: slimdom.Element;
		beforeEach(() => {
			parent = document.appendChild(document.createElement('parent'));
			a = parent.appendChild(document.createElement('a'));
			b = parent.appendChild(document.createElement('b'));
			c = parent.appendChild(document.createElement('c'));
		});

		it('moves a node within its parent', () => {
			parent.moveBefore(c, a);
			expect(parent.childNodes).toEqual([c, a, b]);
			parent.moveBefore(c, null);
			expect(parent.childNodes).toEqual([a, b, c]);
			expect(parent.firstElementChild).toBe(a);
			expect(parent.lastElementChild).toBe(c);
		});

		it('handles moving a node before itself', () => {
			parent.moveBefore(b, b);
			expect(parent.childNodes).toEqual([a, b, c]);
			expect(b.parentNode).toBe(parent);
		});

		it('moves a node to another parent in the same tree', () => {
			const text = b.appendChild(document.createTextNode('text'));
			a.moveBefore(b, null);
			expect(parent.childNodes).toEqual([a, c]);
			expect(a.childNodes).toEqual([b]);
			expect(b.firstChild).toBe(text);
			expect(b.ownerDocument).toBe(document);
		});

		it('can move nodes in a disconnected tree', () => {
			const root = document.createElement('root');
			const x = root.appendChild(document.createElement('x'));
			const y = root.appendChild(document.createComment('y'));
			root.moveBefore(y, x);
			expect(root.childNodes).toEqual([y, x]);
		});

		it('throws if the node is in a different tree', () => {
			const other = document.createElement('other');
			expect(() => parent.moveBefore(other, null)).toThrow('HierarchyRequestError');
			const otherDocument = new slimdom.Document();
			const otherElement = otherDocument.appendChild(otherDocument.createElement('other'));
			expect(() => otherElement.moveBefore(a, null)).toThrow('HierarchyRequestError');
		});

		it('throws if the node is an inclusive ancestor of the new parent', () => {
			expect(() => a.moveBefore(parent, null)).toThrow('HierarchyRequestError');
			expect(() => a.moveBefore(a, null)).toThrow('HierarchyRequestError');
		});

		it('throws if child is not a child of the new parent', () => {
			expect(() => a.moveBefore(b, c)).toThrow('NotFoundError');
		});

		it('throws if the node is not an element or character data node', () => {
			const fragment = document.createDocumentFragment();
			const fragmentChild = fragment.appendChild(document.createElement('child'));
			expect(() => fragmentChild.moveBefore(fragment, null)).toThrow('HierarchyRequestError');
			const doctype = document.insertBefore(
				document.implementation.createDocumentType('html', '', ''),
				parent
			);
			expect(() => parent.moveBefore(doctype, null)).toThrow('HierarchyRequestError');
		});

		it('throws if moving a text node under a document', () => {
			const text = a.appendChild(document.createTextNode('text'));
			expect(() => document.moveBefore(text, null)).toThrow('HierarchyRequestError');
		});

		it('throws if moving an element under a document that already has an element child', () => {
			expect(() => document.moveBefore(a, null)).toThrow('HierarchyRequestError');
		});

		it('throws if moving the document element within its document', () => {
			// This follows the current wording of the spec, which may not be intended, see
			// https://github.com/whatwg/dom/issues/1553
			const comment = document.insertBefore(document.createComment('comment'), parent);
			expect(() => document.moveBefore(parent, comment)).toThrow('HierarchyRequestError');
			expect(() => document.moveBefore(parent, null)).toThrow('HierarchyRequestError');
			expect(document.childNodes).toEqual([comment, parent]);
		});

		it('allows moving comments and processing instructions under a document', () => {
			const comment = a.appendChild(document.createComment('comment'));
			const pi = a.appendChild(document.createProcessingInstruction('target', 'data'));
			document.moveBefore(comment, parent);
			document.moveBefore(pi, null);
			expect(document.childNodes).toEqual([comment, parent, pi]);
		});

		it('handles moving a node before itself under a document', () => {
			const comment = document.insertBefore(document.createComment('comment'), parent);
			document.moveBefore(comment, comment);
			expect(document.childNodes).toEqual([comment, parent]);
		});

		it('works on document fragments', () => {
			const fragment = document.createDocumentFragment();
			const x = fragment.appendChild(document.createElement('x'));
			const y = fragment.appendChild(document.createElement('y'));
			fragment.moveBefore(y, x);
			expect(fragment.childNodes).toEqual([y, x]);
		});

		it('handles moving a node before itself in a document fragment', () => {
			const fragment = document.createDocumentFragment();
			const x = fragment.appendChild(document.createElement('x'));
			const y = fragment.appendChild(document.createElement('y'));
			fragment.moveBefore(x, x);
			expect(fragment.childNodes).toEqual([x, y]);
		});

		it('validates its arguments', () => {
			expect(() => (parent as any).moveBefore(a)).toThrow(TypeError);
			expect(() => (parent as any).moveBefore(null, null)).toThrow(TypeError);
			expect(() => (parent as any).moveBefore(a, 'b')).toThrow(TypeError);
		});

		describe('effect on ranges', () => {
			let range: slimdom.Range;
			beforeEach(() => {
				range = document.createRange();
			});

			it('updates ranges inside the moved node', () => {
				const text = b.appendChild(document.createTextNode('text'));
				range.setStart(text, 2);
				range.setEnd(text, 3);
				a.moveBefore(b, null);
				expect(range.startContainer).toBe(parent);
				expect(range.startOffset).toBe(1);
				expect(range.endContainer).toBe(parent);
				expect(range.endOffset).toBe(1);
			});

			it('updates ranges in the old and new parent', () => {
				const x = a.appendChild(document.createElement('x'));
				range.setStart(parent, 3);
				range.collapse(true);
				const range2 = document.createRange();
				range2.setStart(a, 1);
				range2.collapse(true);
				a.moveBefore(c, x);
				expect(range.startContainer).toBe(parent);
				expect(range.startOffset).toBe(2);
				expect(range2.startContainer).toBe(a);
				expect(range2.startOffset).toBe(2);
				range2.detach();
			});
		});
	});
});
