import * as slimdom from '../src/index';

describe('ProcessingInstruction', () => {
	let document: slimdom.Document;
	beforeEach(() => {
		document = new slimdom.Document();
	});

	it('can be created using Document#createProcessingInstruction()', () => {
		const pi = document.createProcessingInstruction('sometarget', 'some data');
		expect(pi.nodeType).toBe(7);
		expect(pi.nodeName).toBe('sometarget');
		expect(pi.nodeValue).toBe('some data');
		expect(pi.target).toBe('sometarget');
		expect(pi.data).toBe('some data');
		expect(pi.ownerDocument).toBe(document);
	});

	it('can be created using its constructor', () => {
		const pi = new slimdom.ProcessingInstruction('sometarget', 'some data');
		expect(pi.nodeType).toBe(7);
		expect(pi.target).toBe('sometarget');
		expect(pi.data).toBe('some data');
		expect(pi.ownerDocument).toBe(slimdom.document);
	});

	it('can be created using its constructor without data', () => {
		const pi = new slimdom.ProcessingInstruction('sometarget');
		expect(pi.target).toBe('sometarget');
		expect(pi.data).toBe('');
		expect(pi.ownerDocument).toBe(slimdom.document);
	});

	it('throws if constructed with an invalid target', () => {
		expect(() => new slimdom.ProcessingInstruction('not a name', 'data')).toThrow(
			'InvalidCharacterError'
		);
	});

	it('throws if constructed with data containing "?>"', () => {
		expect(() => new slimdom.ProcessingInstruction('target', 'some ?> data')).toThrow(
			'InvalidCharacterError'
		);
	});

	it('can be cloned', () => {
		const pi = document.createProcessingInstruction('sometarget', 'some data');
		var copy = pi.cloneNode();
		expect(copy.nodeType).toBe(7);
		expect(copy.nodeName).toBe('sometarget');
		expect(copy.nodeValue).toBe('some data');
		expect(copy.target).toBe('sometarget');
		expect(copy.data).toBe('some data');
		expect(copy.ownerDocument).toBe(document);
		expect(copy).not.toBe(pi);
	});

	it('can be cloned if its data was changed to contain "?>"', () => {
		const pi = document.createProcessingInstruction('sometarget', 'some data');
		pi.data = 'some ?> data';
		const copy = pi.cloneNode();
		expect(copy.target).toBe('sometarget');
		expect(copy.data).toBe('some ?> data');
		expect(copy.ownerDocument).toBe(document);
	});

	it('can set data using textContent', () => {
		const pi = document.createProcessingInstruction('sometarget', 'some data');
		pi.textContent = 'other data';
		expect(pi.data).toBe('other data');
	});
});
