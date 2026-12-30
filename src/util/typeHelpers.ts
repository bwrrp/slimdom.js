import { expectObject } from './errorHelpers';

export function asUnsignedLong(number: number): number {
	return number >>> 0;
}

export function asUnsignedShort(number: number): number {
	return number & 0xffff;
}

export function asRequiredMember<T>(value: T | undefined, name: string): T {
	// A required dictionary member must be present
	if (value === undefined) {
		throw new TypeError(`Required dictionary member "${name}" is missing`);
	}

	return value;
}

export function asOptionalBoolean(value: boolean | undefined): boolean | undefined {
	// Keep a missing optional dictionary member missing, convert others to boolean
	return value === undefined ? undefined : Boolean(value);
}

export function legacyNullToEmptyString(value: string | null): string {
	// Treat null as empty string
	if (value === null) {
		return '';
	}

	// Coerce other values to string
	return String(value);
}

export function ifNullActAsIfEmptyString(value: string | null | undefined): string {
	// Treat both undefined and null as empty string
	if (value === undefined || value === null) {
		return '';
	}

	// Coerce other values to string
	return String(value);
}

export function asObject<T>(value: T, Constructor: any): T {
	expectObject(value, Constructor);

	return value;
}

export function asNullableObject<T>(value: T | null | undefined, Constructor: any): T | null {
	if (value === undefined || value === null) {
		return null;
	}

	return asObject(value, Constructor);
}

export function asNullableString(value: string | null | undefined): string | null {
	// Treat undefined as null
	if (value === undefined) {
		return null;
	}

	return value;
}
