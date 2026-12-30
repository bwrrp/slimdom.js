import { WithPosition } from './parserEvents';
import { isWhitespace, matchesCharProduction } from './xmlProductions';

function offsetToCoords(input: string, offset: number): { line: number; char: number } {
	// Assumes normalized line endings
	let line = 1;
	let char = 1;
	let i = 0;
	while (i < offset) {
		const cp = input.codePointAt(i)!;
		const l = cp > 0xffff ? 2 : 1;
		char++;
		i += l;
		if (cp === 0xa) {
			line++;
			char = 1;
		}
	}
	return { line, char };
}

function replaceInvalidCharacters(input: string): string {
	return Array.from(input, (char) =>
		matchesCharProduction(char) ? char : '[invalid character]'
	).join('');
}

const enum TruncateSide {
	Start,
	End,
	Inside,
}

function truncate(input: string, side: TruncateSide, max: number): string {
	const ELLIPSIS = '\u{2026}';
	const chars = Array.from(input);
	if (chars.length < max) {
		return input;
	}
	switch (side) {
		case TruncateSide.Start:
			return ELLIPSIS + chars.slice(-max).join('');
		case TruncateSide.End:
			return chars.slice(0, max).join('') + ELLIPSIS;
	}
	const halfLength = Math.min(chars.length / 2, max / 2) | 0;
	return chars.slice(0, halfLength).join('') + ELLIPSIS + chars.slice(-halfLength).join('');
}

function highlightError(input: string, start: number, end: number): string {
	const inside = truncate(
		replaceInvalidCharacters(input.substring(start, end)),
		TruncateSide.Inside,
		30
	);
	const newlineIndexBefore = input.lastIndexOf('\n', start);
	const lineBefore = truncate(
		replaceInvalidCharacters(input.substring(newlineIndexBefore + 1, start)),
		TruncateSide.Start,
		55 - inside.length
	);
	const newlineIndexAfter = input.indexOf('\n', end);
	const lineAfter = truncate(
		replaceInvalidCharacters(
			newlineIndexAfter > 0 ? input.substring(end, newlineIndexAfter) : input.substring(end)
		),
		TruncateSide.End,
		80 - inside.length - lineBefore.length
	);
	const indent = Array.from(lineBefore, (c) => (isWhitespace(c) ? c : ' ')).join('');
	const squiggle = '^'.repeat(Math.max(Array.from(inside).length, 1));
	return `${lineBefore}${inside}${lineAfter}\n${indent}${squiggle}`;
}

export function throwErrorWithContext(message: string, event: WithPosition<unknown>): never {
	const { line, char } = offsetToCoords(event.input, event.start);
	const location = `At line ${line}, character ${char}:`;
	throw new Error(
		`${message}\n${location}\n\n${highlightError(event.input, event.start, event.end)}`
	);
}

export function throwParseError(
	what: string,
	input: string,
	expected: string[],
	offset: number
): never {
	const quoted = Array.from(new Set(expected), (str) =>
		str.includes('"') ? `'${str}'` : `"${str}"`
	);
	const cp = input.codePointAt(offset);
	const actual = cp ? String.fromCodePoint(cp) : '';
	throwErrorWithContext(
		`Parsing ${what} failed, expected ${
			quoted.length > 1 ? 'one of ' + quoted.join(', ') : quoted[0]
		}`,
		{ input, start: offset, end: offset + Math.max(actual.length, 1) }
	);
}
