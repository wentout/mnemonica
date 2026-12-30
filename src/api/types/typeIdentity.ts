'use strict';

import type { TypeDef } from '../../types';

// Constructor identity without adding properties to user-facing constructors.
// Both TypeProxy objects and instance-carried SubTypeProxy functions register here.
const constructorTypes = new WeakMap<object, TypeDef>();

// Per-descriptor private brands, stamped on memory layers (and pending async
// promises). Two constructors with the same name never share a brand.
const typeBrands = new WeakMap<TypeDef, symbol>();

export const getCanonicalType = (type: TypeDef): TypeDef => {
	const canonical = constructorTypes.get(type);
	const result = canonical || type;
	return result;
};

export const registerTypeConstructor = (source: object, type: TypeDef): void => {
	constructorTypes.set(source, getCanonicalType(type));
};

export const getTypeForConstructor = (source: object): TypeDef | undefined => {
	const result = constructorTypes.get(source);
	return result;
};

export const getTypeBrand = (type: TypeDef): symbol => {
	const canonical = getCanonicalType(type);
	let brand = typeBrands.get(canonical);
	if (brand === undefined) {
		brand = Symbol(canonical.TypeName);
		typeBrands.set(canonical, brand);
	}
	return brand;
};

export const installTypeBrand = (target: object, type: TypeDef): void => {
	const brand = getTypeBrand(type);
	Object.defineProperty(
		target,
		brand,
		{ value : true }
	);
};

// Brand-only lineage membership (used by utils.instanceof): no constructor
// name is read, so intentional constructor renames do not break the answer.
export const hasTypeBrand = (instance: unknown, type: TypeDef): boolean => {
	if (typeof instance !== 'object' && typeof instance !== 'function') {
		return false;
	}
	if (instance === null) {
		return false;
	}
	const brand = getTypeBrand(type);
	const result = brand in instance;
	return result;
};
