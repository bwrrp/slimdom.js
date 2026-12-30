import * as slimdom from '../src/index';

describe('MutationObserver', () => {
	let document: slimdom.Document;
	let observer: slimdom.MutationObserver;
	let calls: { records: slimdom.MutationRecord[]; observer: slimdom.MutationObserver }[];
	let callbackCalled: boolean;
	function callback(records: slimdom.MutationRecord[], observer: slimdom.MutationObserver) {
		callbackCalled = true;
		calls.push({ records, observer });
	}

	beforeEach(() => {
		document = new slimdom.Document();
		observer = new slimdom.MutationObserver(callback);
		calls = [];
		callbackCalled = false;
	});

	afterEach(() => {
		observer.disconnect();
	});

	interface ExpectedRecord {
		type?: string;
		target?: slimdom.Node;
		oldValue?: string | null;
		attributeName?: string;
		attributeNamespace?: string | null;
		addedNodes?: slimdom.Node[];
		removedNodes?: slimdom.Node[];
		previousSibling?: slimdom.Node | null;
		nextSibling?: slimdom.Node | null;
	}

	function assertRecords(records: slimdom.MutationRecord[], expected: ExpectedRecord[]): void {
		expect(records.length).toBe(expected.length);
		expected.forEach((expectedRecord, i) => {
			const actualRecord = records[i];
			Object.keys(expectedRecord).forEach((key) => {
				const expectedValue = (expectedRecord as any)[key];
				const actualValue = (actualRecord as any)[key];
				if (Array.isArray(expectedValue)) {
					expect(actualValue).toEqual(expectedValue);
				} else {
					expect(actualValue).toBe(expectedValue);
				}
			});
		});
	}

	describe('.observe', () => {
		it("throws if options doesn't specify the types of mutation to observe", () => {
			const observer = new slimdom.MutationObserver(() => {});
			expect(() => observer.observe(document, {})).toThrow(TypeError);
		});

		it('throws if asking for the old value of attributes without observing them', () => {
			const observer = new slimdom.MutationObserver(() => {});
			expect(() =>
				observer.observe(document, {
					attributes: false,
					attributeOldValue: true,
					childList: true,
				})
			).toThrow(TypeError);
		});

		it('throws if asking for the old value of character data without observing them', () => {
			const observer = new slimdom.MutationObserver(() => {});
			expect(() =>
				observer.observe(document, {
					characterData: false,
					characterDataOldValue: true,
					childList: true,
				})
			).toThrow(TypeError);
		});

		it('does not modify the options object', () => {
			const observer = new slimdom.MutationObserver(() => {});
			const options = { attributeOldValue: true, characterDataOldValue: true };
			observer.observe(document, options);
			expect(options).toEqual({ attributeOldValue: true, characterDataOldValue: true });
		});
	});

	type TestCase = (observer: slimdom.MutationObserver) => ExpectedRecord[] | null;
	const cases: { [description: string]: TestCase } = {
		'responds to text changes': (observer) => {
			const element = document.createElement('test');
			const text = element.appendChild(document.createTextNode('text'));
			observer.observe(element, { subtree: true, characterData: true });

			text.data = 'meep';

			return [{ type: 'characterData', oldValue: null, target: text }];
		},

		'records previous text values': (observer) => {
			const element = document.createElement('test');
			const text = element.appendChild(document.createTextNode('text'));
			observer.observe(element, { subtree: true, characterDataOldValue: true });

			text.data = 'meep';

			return [{ type: 'characterData', oldValue: 'text', target: text }];
		},

		'responds to attribute changes': (observer) => {
			const element = document.createElement('test');
			element.setAttribute('attr', 'value');
			observer.observe(element, { attributes: true });

			// Even same-value changes generate records
			element.setAttribute('attr', 'value');
			element.setAttributeNS('http://www.example.com/ns', 'prf:attr', 'value');

			return [
				{
					type: 'attributes',
					target: element,
					attributeName: 'attr',
					attributeNamespace: null,
					oldValue: null,
				},
				{
					type: 'attributes',
					target: element,
					attributeName: 'attr',
					attributeNamespace: 'http://www.example.com/ns',
					oldValue: null,
				},
			];
		},

		'records previous attribute values': (observer) => {
			const element = document.createElement('test');
			element.setAttribute('attr', 'value');
			observer.observe(element, { attributeOldValue: true });

			// Even same-value changes generate records
			element.setAttribute('attr', 'value');
			element.setAttributeNS('http://www.example.com/ns', 'prf:attr', 'value');

			return [
				{
					type: 'attributes',
					target: element,
					attributeName: 'attr',
					attributeNamespace: null,
					oldValue: 'value',
				},
				{
					type: 'attributes',
					target: element,
					attributeName: 'attr',
					attributeNamespace: 'http://www.example.com/ns',
					oldValue: null,
				},
			];
		},

		'responds to insertions (appendChild)': (observer) => {
			const comment = document.appendChild(document.createComment('test'));
			const element = document.createElement('child');
			observer.observe(document, { childList: true });

			document.appendChild(element);

			return [
				{
					type: 'childList',
					target: document,
					addedNodes: [element],
					removedNodes: [],
					previousSibling: comment,
					nextSibling: null,
				},
			];
		},

		'responds to insertions (replaceChild)': (observer) => {
			const parent = document.appendChild(document.createElement('parent'));
			const oldChild = parent.appendChild(document.createElement('old'));
			const newChild = document.createElement('new');
			observer.observe(document, { childList: true, subtree: true });
			parent.replaceChild(newChild, oldChild);

			return [
				{
					type: 'childList',
					target: parent,
					addedNodes: [newChild],
					removedNodes: [oldChild],
					nextSibling: null,
					previousSibling: null,
				},
			];
		},

		'responds to replaceChildren with an existing child': (observer) => {
			const parent = document.appendChild(document.createElement('parent'));
			const first = parent.appendChild(document.createElement('first'));
			const second = parent.appendChild(document.createElement('second'));
			observer.observe(document, { childList: true, subtree: true });
			parent.replaceChildren(second);

			return [
				{
					type: 'childList',
					target: parent,
					addedNodes: [second],
					removedNodes: [first, second],
					nextSibling: null,
					previousSibling: null,
				},
			];
		},

		'responds to moves (insertBefore)': (observer) => {
			const comment = document.appendChild(document.createComment('comment'));
			const element = document.appendChild(document.createElement('element'));
			const text = element.appendChild(document.createTextNode('text'));
			observer.observe(document, { childList: true, subtree: true });

			element.insertBefore(comment, text);

			return [
				{
					type: 'childList',
					target: document,
					addedNodes: [],
					removedNodes: [comment],
					nextSibling: element,
					previousSibling: null,
				},
				{
					type: 'childList',
					target: element,
					addedNodes: [comment],
					removedNodes: [],
					nextSibling: text,
					previousSibling: null,
				},
			];
		},

		'responds to non-moves (insertBefore itself)': (observer) => {
			const parent = document.createElement('parent');
			const previousSibling = parent.appendChild(document.createElement('previousSibling'));
			const element = parent.appendChild(document.createElement('element'));
			const nextSibling = parent.appendChild(document.createElement('nextSibling'));
			observer.observe(parent, { childList: true });

			parent.insertBefore(element, element);

			return [
				{
					type: 'childList',
					target: parent,
					addedNodes: [],
					removedNodes: [element],
					nextSibling: nextSibling,
					previousSibling: previousSibling,
				},
				{
					type: 'childList',
					target: parent,
					addedNodes: [element],
					removedNodes: [],
					nextSibling: nextSibling,
					previousSibling: previousSibling,
				},
			];
		},

		'responds to non-moves (insertBefore its next sibling)': (observer) => {
			const parent = document.createElement('parent');
			const previousSibling = parent.appendChild(document.createElement('previousSibling'));
			const element = parent.appendChild(document.createElement('element'));
			const nextSibling = parent.appendChild(document.createElement('nextSibling'));
			observer.observe(parent, { childList: true });

			parent.insertBefore(element, nextSibling);

			return [
				{
					type: 'childList',
					target: parent,
					addedNodes: [],
					removedNodes: [element],
					nextSibling: nextSibling,
					previousSibling: previousSibling,
				},
				{
					type: 'childList',
					target: parent,
					addedNodes: [element],
					removedNodes: [],
					nextSibling: nextSibling,
					previousSibling: previousSibling,
				},
			];
		},

		'responds to setting textContent': (observer) => {
			const parent = document.createElement('parent');
			const oldChild = parent.appendChild(document.createElement('old'));
			observer.observe(parent, { childList: true });

			parent.textContent = 'new text';
			const textNode = parent.firstChild!;

			return [
				{
					type: 'childList',
					target: parent,
					addedNodes: [textNode],
					removedNodes: [oldChild],
					nextSibling: null,
					previousSibling: null,
				},
			];
		},

		'does not respond to setting textContent to empty if there were no children': (
			observer
		) => {
			const parent = document.createElement('parent');
			observer.observe(parent, { childList: true });

			parent.textContent = '';

			return null;
		},

		'does not respond to inserting an empty document fragment': (observer) => {
			const element = document.createElement('test');
			const fragment = document.createDocumentFragment();
			observer.observe(element, { childList: true, subtree: true });
			observer.observe(fragment, { childList: true, subtree: true });
			element.appendChild(fragment);

			return null;
		},

		'does not respond to attribute changes if the attributes option is not set': (observer) => {
			const element = document.createElement('test');
			observer.observe(element, { attributes: false, childList: true });
			element.setAttribute('test', 'value');

			return null;
		},

		'does not respond to character data changes if the characterData option is not set': (
			observer
		) => {
			const text = document.createTextNode('test');
			observer.observe(text, { childList: true, characterData: false });
			text.nodeValue = 'prrrt';

			return null;
		},

		'does not respond to childList changes if the childList option is not set': (observer) => {
			const element = document.createElement('test');
			observer.observe(element, { attributes: true, childList: false });
			element.appendChild(document.createElement('child'));

			return null;
		},

		'does not respond to subtree mutations if the subtree option is not set': (observer) => {
			const element = document.appendChild(document.createElement('test'));
			observer.observe(document, { attributes: true, childList: true });
			element.appendChild(document.createElement('child'));
			element.setAttribute('test', 'value');

			return null;
		},

		'only responds once to subtree mutations, even when observing multiple ancestors': (
			observer
		) => {
			const element = document.appendChild(document.createElement('element'));
			observer.observe(document, { childList: true, subtree: true });
			observer.observe(element, { childList: true, subtree: true });
			const comment = element.appendChild(document.createComment('test'));

			return [
				{
					type: 'childList',
					target: element,
					addedNodes: [comment],
					removedNodes: [],
					previousSibling: null,
					nextSibling: null,
				},
			];
		},

		'continues tracking under a removed node until javascript re-enters the event loop': (
			observer
		) => {
			const parent = document.appendChild(document.createElement('parent'));
			const child = parent.appendChild(document.createElement('child'));
			const text = child.appendChild(document.createTextNode('text'));
			observer.observe(document, {
				childList: true,
				characterDataOldValue: true,
				subtree: true,
			});
			document.removeChild(parent);
			parent.removeChild(child);
			text.data = 'test';

			return [
				{
					type: 'childList',
					target: document,
					removedNodes: [parent],
				},
				{
					type: 'childList',
					target: parent,
					removedNodes: [child],
				},
				{
					type: 'characterData',
					target: text,
					oldValue: 'text',
				},
			];
		},

		'does not add transient registered observers for non-subtree observers': (observer) => {
			const parent = document.appendChild(document.createElement('parent'));
			const child = parent.appendChild(document.createElement('child'));
			const text = child.appendChild(document.createTextNode('text'));
			observer.observe(document, {
				childList: true,
				characterDataOldValue: true,
				subtree: false,
			});
			document.removeChild(parent);
			parent.removeChild(child);
			text.data = 'test';

			return [
				{
					type: 'childList',
					target: document,
					removedNodes: [parent],
				},
			];
		},

		'removes transient observers when observe is called for the same observer': (observer) => {
			const parent = document.appendChild(document.createElement('parent'));
			const child = parent.appendChild(document.createElement('child'));
			const text = child.appendChild(document.createTextNode('text'));
			observer.observe(document, {
				childList: true,
				characterDataOldValue: true,
				subtree: true,
			});
			document.removeChild(parent);
			observer.observe(document, {
				childList: true,
				characterDataOldValue: true,
				subtree: true,
			});
			parent.removeChild(child);
			text.data = 'test';

			return [
				{
					type: 'childList',
					target: document,
					removedNodes: [parent],
				},
			];
		},

		'does not remove transient observers when observe is called for a different observer': (
			observer
		) => {
			const parent = document.appendChild(document.createElement('parent'));
			const child = parent.appendChild(document.createElement('child'));
			const text = child.appendChild(document.createTextNode('text'));
			observer.observe(document, {
				childList: true,
				characterDataOldValue: true,
				subtree: true,
			});
			const otherObserver = new slimdom.MutationObserver(callback);
			otherObserver.observe(document, {
				childList: true,
				characterDataOldValue: true,
				subtree: true,
			});
			document.removeChild(parent);
			otherObserver.observe(document, {
				childList: true,
				characterDataOldValue: true,
				subtree: true,
			});
			parent.removeChild(child);
			text.data = 'test';

			assertRecords(otherObserver.takeRecords(), [
				{
					type: 'childList',
					target: document,
					removedNodes: [parent],
				},
			]);

			return [
				{
					type: 'childList',
					target: document,
					removedNodes: [parent],
				},
				{
					type: 'childList',
					target: parent,
					removedNodes: [child],
				},
				{
					type: 'characterData',
					target: text,
					oldValue: 'text',
				},
			];
		},

		'does not remove transient observers when observe is called for a different subtree': (
			observer
		) => {
			const parent = document.appendChild(document.createElement('parent'));
			const child1 = parent.appendChild(document.createElement('child1'));
			const child2 = parent.appendChild(document.createElement('child2'));
			observer.observe(parent, { childList: true, subtree: true });
			observer.observe(child1, { childList: true, subtree: true });
			observer.observe(child2, { childList: true, subtree: true });
			parent.removeChild(child1);
			observer.observe(child2, { childList: true, subtree: true });
			const comment1 = child1.appendChild(document.createComment('test'));
			const comment2 = child2.appendChild(document.createComment('test'));

			return [
				{
					type: 'childList',
					target: parent,
					removedNodes: [child1],
				},
				{
					type: 'childList',
					target: child1,
					addedNodes: [comment1],
				},
				{
					type: 'childList',
					target: child2,
					addedNodes: [comment2],
				},
			];
		},

		'does not observe after being disconnected': (observer) => {
			observer.observe(document, { childList: true });
			observer.disconnect();
			document.appendChild(document.createComment('test'));

			return null;
		},

		'does not affect other observers when disconnected': (observer) => {
			const otherObserver = new slimdom.MutationObserver(callback);
			otherObserver.observe(document, { childList: true, subtree: true });
			observer.observe(document, { childList: true });
			observer.disconnect();
			const comment = document.appendChild(document.createComment('test'));

			assertRecords(otherObserver.takeRecords(), [
				{
					type: 'childList',
					target: document,
					addedNodes: [comment],
				},
			]);

			return null;
		},

		'records the correct siblings when appending the last child to its own parent': (
			observer
		) => {
			const parent = document.createElement('parent');
			const a = parent.appendChild(document.createElement('a'));
			const b = parent.appendChild(document.createElement('b'));
			observer.observe(parent, { childList: true });

			parent.appendChild(b);

			return [
				{ type: 'childList', target: parent, removedNodes: [b], previousSibling: a },
				{ type: 'childList', target: parent, addedNodes: [b], previousSibling: a },
			];
		},

		'records the correct siblings when replacing a child with its previous sibling': (
			observer
		) => {
			// The spec reports node as its own previous sibling here, browsers do not (see
			// https://github.com/whatwg/dom/issues/1537)
			const parent = document.createElement('parent');
			const a = parent.appendChild(document.createElement('a'));
			const b = parent.appendChild(document.createElement('b'));
			const c = parent.appendChild(document.createElement('c'));
			const d = parent.appendChild(document.createElement('d'));
			observer.observe(parent, { childList: true });

			parent.replaceChild(b, c);

			return [
				{
					type: 'childList',
					target: parent,
					removedNodes: [b],
					previousSibling: a,
					nextSibling: c,
				},
				{
					type: 'childList',
					target: parent,
					addedNodes: [b],
					removedNodes: [c],
					previousSibling: a,
					nextSibling: d,
				},
			];
		},

		'records a single record when replacing children with an existing child': (observer) => {
			const parent = document.createElement('parent');
			const a = parent.appendChild(document.createElement('a'));
			const b = parent.appendChild(document.createElement('b'));
			const c = parent.appendChild(document.createElement('c'));
			observer.observe(parent, { childList: true });

			parent.replaceChildren(b);

			return [
				{
					type: 'childList',
					target: parent,
					addedNodes: [b],
					removedNodes: [a, b, c],
					previousSibling: null,
					nextSibling: null,
				},
			];
		},

		'records a removal and an addition for moveBefore': (observer) => {
			const parent = document.createElement('parent');
			const a = parent.appendChild(document.createElement('a'));
			const b = parent.appendChild(document.createElement('b'));
			const c = parent.appendChild(document.createElement('c'));
			const x = a.appendChild(document.createElement('x'));
			observer.observe(parent, { childList: true, subtree: true });

			a.moveBefore(c, x);

			return [
				{
					type: 'childList',
					target: parent,
					addedNodes: [],
					removedNodes: [c],
					previousSibling: b,
					nextSibling: null,
				},
				{
					type: 'childList',
					target: a,
					addedNodes: [c],
					removedNodes: [],
					previousSibling: null,
					nextSibling: x,
				},
			];
		},

		'records a move before itself as a removal and an addition': (observer) => {
			const parent = document.createElement('parent');
			const a = parent.appendChild(document.createElement('a'));
			const b = parent.appendChild(document.createElement('b'));
			const c = parent.appendChild(document.createElement('c'));
			observer.observe(parent, { childList: true });

			parent.moveBefore(b, b);

			return [
				{ type: 'childList', removedNodes: [b], previousSibling: a, nextSibling: c },
				{ type: 'childList', addedNodes: [b], previousSibling: a, nextSibling: c },
			];
		},

		'records each text node merge during normalize separately': (observer) => {
			const parent = document.appendChild(document.createElement('parent'));
			const a = parent.appendChild(document.createTextNode('a'));
			const b = parent.appendChild(document.createTextNode('b'));
			const c = parent.appendChild(document.createTextNode('c'));
			observer.observe(parent, { childList: true, characterData: true, subtree: true });

			parent.normalize();

			return [
				{ type: 'characterData', target: a },
				{ type: 'childList', removedNodes: [b], previousSibling: a, nextSibling: c },
				{ type: 'characterData', target: a },
				{ type: 'childList', removedNodes: [c], previousSibling: a, nextSibling: null },
			];
		},

		'does not record anything when normalizing a normalized subtree': (observer) => {
			const parent = document.appendChild(document.createElement('parent'));
			parent.appendChild(document.createTextNode('a'));
			parent
				.appendChild(document.createElement('child'))
				.appendChild(document.createTextNode('b'));
			parent.appendChild(document.createTextNode('c'));
			observer.observe(parent, { childList: true, characterData: true, subtree: true });

			parent.normalize();

			return null;
		},
	};

	// Mutation Observer callbacks run in a microtask, which run before normal tasks such as a
	// setTimeout callback
	function waitForNextTask(): Promise<void> {
		return new Promise((resolve) => {
			setTimeout(() => resolve(), 0);
		});
	}

	describe('notification order', () => {
		it('calls the callbacks in the order in which the observers were created', async () => {
			const order: string[] = [];
			const first = new slimdom.MutationObserver(() => order.push('first'));
			const second = new slimdom.MutationObserver(() => order.push('second'));
			const element1 = document.appendChild(document.createElement('element1'));
			const element2 = element1.appendChild(document.createElement('element2'));
			first.observe(element1, { attributes: true });
			second.observe(element2, { attributes: true });

			element2.setAttribute('test', 'value');
			element1.setAttribute('test', 'value');
			await waitForNextTask();

			expect(order).toEqual(['first', 'second']);
			first.disconnect();
			second.disconnect();
		});
	});

	describe('synchronous usage', () => {
		for (const description of Object.keys(cases)) {
			const testCase = cases[description];
			it(description, async () => {
				const expected = testCase(observer) || [];

				const records = observer.takeRecords();
				assertRecords(records, expected);

				await waitForNextTask();

				expect(callbackCalled).toBe(false);
			});
		}
	});

	describe('callbacks', () => {
		it('are called in the first microtask after the mutation', async () => {
			const element = document.appendChild(document.createElement('element'));
			const otherObserver = new slimdom.MutationObserver(callback);
			observer.observe(element, { attributes: true });
			otherObserver.observe(element, { attributes: true });
			element.setAttribute('test', 'value');

			await Promise.resolve();

			expect(calls.length).toBe(2);
			expect(calls[0].observer).toBe(observer);
			expect(calls[1].observer).toBe(otherObserver);
			otherObserver.disconnect();
		});

		it('are not called if the observer is disconnected before notification', async () => {
			const element = document.appendChild(document.createElement('element'));
			observer.observe(element, { attributes: true });
			element.setAttribute('test', 'value');
			observer.disconnect();

			await waitForNextTask();

			expect(callbackCalled).toBe(false);
		});

		it('are not called for an observer disconnected by an earlier callback', async () => {
			const element = document.appendChild(document.createElement('element'));
			let secondCalled = false;
			const first = new slimdom.MutationObserver(() => second.disconnect());
			const second = new slimdom.MutationObserver(() => {
				secondCalled = true;
			});
			first.observe(element, { attributes: true });
			second.observe(element, { attributes: true });
			element.setAttribute('test', 'value');

			await waitForNextTask();

			expect(secondCalled).toBe(false);
			first.disconnect();
		});

		it('are called again for mutations made by a callback', async () => {
			const element = document.appendChild(document.createElement('element'));
			const attributeNames: string[][] = [];
			const mutatingObserver = new slimdom.MutationObserver((records) => {
				attributeNames.push(records.map((record) => record.attributeName!));
				if (attributeNames.length === 1) {
					element.setAttribute('second', 'value');
				}
			});
			mutatingObserver.observe(element, { attributes: true });
			element.setAttribute('first', 'value');

			await waitForNextTask();

			expect(attributeNames).toEqual([['first'], ['second']]);
			mutatingObserver.disconnect();
		});

		describe('in environments without WeakRef', () => {
			let oldWeakRef: any;
			beforeAll(() => {
				oldWeakRef = (global as any).WeakRef;
				delete (global as any).WeakRef;
			});
			afterAll(() => {
				(global as any).WeakRef = oldWeakRef;
			});

			it('are called until the observer is disconnected', async () => {
				const element = document.appendChild(document.createElement('element'));
				observer.observe(element, { attributes: true });
				element.setAttribute('first', 'value');
				await waitForNextTask();
				expect(calls.length).toBe(1);

				observer.disconnect();
				element.setAttribute('second', 'value');
				await waitForNextTask();
				expect(calls.length).toBe(1);
			});
		});

		it('report exceptions and still call the other callbacks', () => {
			const microtasks: (() => void)[] = [];
			const queueMicrotaskSpy = jest
				.spyOn(globalThis, 'queueMicrotask')
				.mockImplementation((microtask) => {
					microtasks.push(microtask);
				});
			try {
				const error = new Error('callback failed');
				const throwingObserver = new slimdom.MutationObserver(() => {
					throw error;
				});
				const element = document.appendChild(document.createElement('element'));
				throwingObserver.observe(element, { attributes: true });
				observer.observe(element, { attributes: true });
				element.setAttribute('test', 'value');

				// Notify mutation observers
				expect(microtasks.length).toBe(1);
				microtasks[0]();
				expect(calls.length).toBe(1);

				// Report the exception
				expect(microtasks.length).toBe(2);
				expect(microtasks[1]).toThrow(error);
				throwingObserver.disconnect();
			} finally {
				queueMicrotaskSpy.mockRestore();
			}
		});
	});

	describe('asynchronous usage', () => {
		let observer: slimdom.MutationObserver;
		beforeEach(() => {
			observer = new slimdom.MutationObserver(callback);
		});

		afterEach(() => {
			observer.disconnect();
		});

		for (const description of Object.keys(cases)) {
			const testCase = cases[description];
			it(description, async () => {
				const expected = testCase(observer);

				await waitForNextTask();

				if (expected !== null) {
					expect(callbackCalled).toBe(true);
					expect(calls.length).toBe(1);
					expect(calls[0].observer).toBe(observer);
					assertRecords(calls[0].records, expected);
				} else {
					expect(callbackCalled).toBe(false);
				}
			});
		}
	});

	describe('transient registered observers', () => {
		it('are removed the next time observers are notified, even without records', async () => {
			const root = document.appendChild(document.createElement('root'));
			const child = root.appendChild(document.createElement('child'));
			observer.observe(root, { attributes: true, subtree: true });

			root.removeChild(child);
			await waitForNextTask();
			child.setAttribute('test', 'value');
			await waitForNextTask();

			expect(callbackCalled).toBe(false);
		});

		it('report mutations in a removed subtree until then', () => {
			const root = document.appendChild(document.createElement('root'));
			const child = root.appendChild(document.createElement('child'));
			observer.observe(root, { attributes: true, subtree: true });

			root.removeChild(child);
			child.setAttribute('test', 'value');

			assertRecords(observer.takeRecords(), [
				{ type: 'attributes', target: child, attributeName: 'test' },
			]);
		});

		it('report mutations in a subtree that was removed, re-inserted and removed again', () => {
			const root = document.appendChild(document.createElement('root'));
			const child = root.appendChild(document.createElement('child'));
			observer.observe(root, { attributes: true, childList: true, subtree: true });

			root.removeChild(child);
			root.appendChild(child);
			root.removeChild(child);
			child.setAttribute('test', 'value');

			assertRecords(observer.takeRecords(), [
				{ type: 'childList', target: root, removedNodes: [child] },
				{ type: 'childList', target: root, addedNodes: [child] },
				{ type: 'childList', target: root, removedNodes: [child] },
				{ type: 'attributes', target: child, attributeName: 'test' },
			]);
		});

		it('are all removed when the observer observes their source again', () => {
			const root = document.appendChild(document.createElement('root'));
			const other = document.createElement('other');
			const child = root.appendChild(document.createElement('child'));
			const otherChild = other.appendChild(document.createElement('otherChild'));
			observer.observe(root, { attributes: true, subtree: true });
			observer.observe(other, { attributes: true, subtree: true });

			root.removeChild(child);
			other.removeChild(otherChild);
			observer.observe(root, { attributes: true, subtree: true });
			child.setAttribute('test', 'value');

			expect(observer.takeRecords()).toEqual([]);
		});

		it('use the source of a transient registered observer for nodes removed below it', () => {
			const root = document.appendChild(document.createElement('root'));
			const child = root.appendChild(document.createElement('child'));
			const grandchild = child.appendChild(document.createElement('grandchild'));
			observer.observe(root, { attributes: true, subtree: true });

			root.removeChild(child);
			child.removeChild(grandchild);
			observer.observe(root, { attributes: true, subtree: true });
			grandchild.setAttribute('test', 'value');

			expect(observer.takeRecords()).toEqual([]);
		});

		it('are removed by disconnect', () => {
			const root = document.appendChild(document.createElement('root'));
			const child = root.appendChild(document.createElement('child'));
			observer.observe(root, { attributes: true, subtree: true });

			root.removeChild(child);
			observer.disconnect();
			child.setAttribute('test', 'value');

			expect(observer.takeRecords()).toEqual([]);
		});

		it('are removed by disconnect without affecting other observers', () => {
			const root = document.appendChild(document.createElement('root'));
			const child = root.appendChild(document.createElement('child'));
			const otherObserver = new slimdom.MutationObserver(callback);
			observer.observe(root, { attributes: true, subtree: true });
			observer.observe(child, { attributes: true });
			otherObserver.observe(child, { attributes: true });

			root.removeChild(child);
			observer.disconnect();
			child.setAttribute('test', 'value');

			assertRecords(otherObserver.takeRecords(), [
				{ type: 'attributes', target: child, attributeName: 'test' },
			]);
			otherObserver.disconnect();
		});

		it('are ignored when observing the removed node', () => {
			const root = document.appendChild(document.createElement('root'));
			const child = root.appendChild(document.createElement('child'));
			const grandchild = child.appendChild(document.createElement('grandchild'));
			observer.observe(root, { childList: true, subtree: true });

			root.removeChild(child);
			observer.observe(child, { attributes: true });
			child.removeChild(grandchild);

			assertRecords(observer.takeRecords(), [
				{ type: 'childList', target: root, removedNodes: [child] },
				{ type: 'childList', target: child, removedNodes: [grandchild] },
			]);
		});

		it('are added when a node is moved out of an observed subtree', () => {
			const root = document.appendChild(document.createElement('root'));
			const a = root.appendChild(document.createElement('a'));
			const b = root.appendChild(document.createElement('b'));
			const child = a.appendChild(document.createElement('child'));
			observer.observe(a, { attributes: true, subtree: true });

			b.moveBefore(child, null);
			child.setAttribute('test', 'value');

			assertRecords(observer.takeRecords(), [
				{ type: 'attributes', target: child, attributeName: 'test' },
			]);
		});
	});
});
