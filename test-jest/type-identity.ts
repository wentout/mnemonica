'use strict';

import {
	createTypesCollection, apply, call, bind, errors, getProps, SymbolConstructorName, utils
} from '../src/index';

const makeCousins = () => {
	const collection = createTypesCollection();
	const P1 = collection.define('JestIdentityP1', function (this: { parentTag: string }) { this.parentTag = 'P1'; });
	const P2 = collection.define('JestIdentityP2', function (this: { parentTag: string }) { this.parentTag = 'P2'; });
	const X1 = P1.define('Shared', function (this: { tag: string }) { this.tag = 'P1.Shared'; });
	const X2 = P2.define('Shared', function (this: { tag: string }) { this.tag = 'P2.Shared'; });
	return { P1, P2, X1, X2, p1: new P1(), p2: new P2() };
};

describe('exact type identity (descriptor brands, jest)', () => {
	it('distinguishes cousins and collections while ancestors match', () => {
		const { P1, P2, X1, X2, p1, p2 } = makeCousins();
		const x1 = new p1.Shared();
		const x2 = new p2.Shared();
		expect(x1).toBeInstanceOf(X1);
		expect(x2).toBeInstanceOf(X2);
		expect(x2).not.toBeInstanceOf(X1);
		expect(x1).not.toBeInstanceOf(X2);
		expect(x1).toBeInstanceOf(p1.Shared);
		expect(x2).toBeInstanceOf(p2.Shared);
		expect(x1).not.toBeInstanceOf(p2.Shared);
		expect(x1).toBeInstanceOf(P1);
		expect(x1).not.toBeInstanceOf(P2);

		const ca = createTypesCollection();
		const cb = createTypesCollection();
		const A = ca.define('JestWidget', function () {});
		const B = cb.define('JestWidget', function () {});
		expect(new A()).not.toBeInstanceOf(B);
		expect(new B()).not.toBeInstanceOf(A);
		expect(A[Symbol.hasInstance]).not.toBe(B[Symbol.hasInstance]);
	});

	it('instanceof brands do not cross separate module instances', () => {
		const fs = require('fs');
		const Module = require('module');
		const ts = require('typescript');
		const sourcePath = require.resolve('../src/api/types/typeIdentity.ts');
		const code = ts.transpileModule(fs.readFileSync(sourcePath, 'utf8'), {
			compilerOptions : { module : ts.ModuleKind.CommonJS },
		}).outputText;
		const otherModule = new Module('jest-other-type-identity');
		otherModule.paths = module.paths;
		otherModule._compile(code, sourcePath);

		const local = require('../src/api/types/typeIdentity');
		const { X1, p1 } = makeCousins();
		const typeDef = local.getTypeForConstructor(X1);
		const foreignTarget = {};
		otherModule.exports.installTypeBrand(foreignTarget, typeDef);
		const x1 = new p1.Shared();
		expect(otherModule.exports.getTypeBrand(typeDef)).not.toBe(local.getTypeBrand(typeDef));
		expect(foreignTarget).not.toBeInstanceOf(X1);
		expect(utils.instanceof(foreignTarget, X1)).toBe(false);
		expect(x1).toBeInstanceOf(X1);
		expect(otherModule.exports.getTypeBrand(typeDef) in x1).toBe(false);
	});

	it('utils.instanceof is brand-only when constructor names change intentionally', () => {
		const identity = require('../src/api/types/typeIdentity');
		const { P1, P2, X1, p1 } = makeCousins();
		const child = new p1.Shared();
		Object.defineProperty(child.constructor, 'name', {
			value : 'IntentionallyRenamedJestChild',
			configurable : true,
		});
		expect(child instanceof X1).toBe(false);
		expect(utils.instanceof(child, X1)).toBe(true);
		expect(utils.instanceof(child, P1)).toBe(true);

		Object.defineProperty(p1.constructor, 'name', {
			value : 'IntentionallyRenamedJestParent',
			configurable : true,
		});
		expect(child instanceof P1).toBe(false);
		expect(utils.instanceof(child, P1)).toBe(true);
		expect(utils.instanceof(child, P2)).toBe(false);

		const Plain = function Plain () { };
		expect(utils.instanceof(child, null)).toBe(false);
		expect(utils.instanceof(child, Plain)).toBe(false);
		expect(utils.instanceof(1, X1)).toBe(false);
		expect(utils.instanceof(null, X1)).toBe(false);

		const fn = function () { };
		identity.installTypeBrand(fn, identity.getTypeForConstructor(X1));
		expect(utils.instanceof(fn, X1)).toBe(true);
	});

	it('rejects non-object checker inputs and supports derived objects', () => {
		const { X1, p1 } = makeCousins();
		const checker = X1[Symbol.hasInstance] as unknown as (value: object) => boolean;
		const x1 = new p1.Shared();
		expect(checker(1)).toBe(false);
		expect(checker(null as unknown as object)).toBe(false);
		expect(checker(Object.create(null))).toBe(false);

		const identity = require('../src/api/types/typeIdentity');
		const typeDef = identity.getTypeForConstructor(X1);
		const brandedNoConstructor = Object.create(null);
		identity.installTypeBrand(brandedNoConstructor, typeDef);
		const brandedNullProto = new Proxy({}, {
			get (target, prop) {
				if (prop === 'constructor') return X1;
				return Reflect.get(target, prop);
			},
			getPrototypeOf () { return null; },
		});
		identity.installTypeBrand(brandedNullProto, typeDef);
		expect(checker(brandedNoConstructor)).toBe(false);
		expect(checker(brandedNullProto)).toBe(false);
		expect(checker(x1)).toBe(true);
		expect(Object.create(x1) instanceof X1).toBe(true);
	});

	it('runs the passed constructor in apply/call/bind and validates strict parents', () => {
		const { X1, X2, p1, p2 } = makeCousins();
		const viaApply = apply(p1, X1);
		const viaCall = call(p1, X1);
		const viaBind = bind(p1, X1)();
		expect(viaApply.tag).toBe('P1.Shared');
		expect(viaCall.tag).toBe('P1.Shared');
		expect(viaBind.tag).toBe('P1.Shared');
		expect(getProps(viaApply)).toHaveProperty('__type__');
		expect(viaApply).not.toBeInstanceOf(X2);
		expect(() => apply(p2, X1)).toThrow(errors.WRONG_MODIFICATION_PATTERN);
		expect(() => call(p2, X1)).toThrow(errors.WRONG_MODIFICATION_PATTERN);
		expect(() => bind(p2, X1)()).toThrow(errors.WRONG_MODIFICATION_PATTERN);
	});

	it('supports carried subtype functions and non-strict foreign parents', () => {
		const collection = createTypesCollection({ strictChain : false });
		const P1 = collection.define('JestLooseP1', function () {});
		const P2 = collection.define('JestLooseP2', function () {});
		const X1 = P1.define('LooseChild', function (this: { tag: string }) { this.tag = 'exact'; });
		const X2 = P2.define('LooseChild', function (this: { tag: string }) { this.tag = 'wrong'; });
		const p1 = new P1();
		const p2 = new P2();
		expect(apply(p1, p1.LooseChild).tag).toBe('exact');
		const loose = apply(p2, X1);
		expect(loose.tag).toBe('exact');
		expect(loose).toBeInstanceOf(X1);
		expect(loose).not.toBeInstanceOf(X2);
	});

	it('rejects unregistered constructors and unreachable types', () => {
		const { p1, X1 } = makeCousins();
		const Plain = function Plain() {};
		expect(() => apply(p1, Plain)).toThrow(errors.WRONG_MODIFICATION_PATTERN);
		expect(() => apply({}, X1)).toThrow(errors.WRONG_MODIFICATION_PATTERN);
	});

	it('fork and merge preserve exact descriptors', () => {
		const { X1, X2, p1, p2 } = makeCousins();
		const x1 = new p1.Shared();
		const x2 = new p2.Shared();
		const forked = require('../src/utils/fork').fork(x2)() as object;
		expect(forked).toBeInstanceOf(X2);
		expect(forked).not.toBeInstanceOf(X1);

		const ca = createTypesCollection();
		const cb = createTypesCollection();
		const A = ca.define('JestMergeRoot', function (this: { value: string }, data: { value: string }) { this.value = data.value; });
		const B = cb.define('JestMergeRoot', function () {});
		const a = new A({ value : 'a' });
		const b = new B();
		const merged = require('../src/utils/merge').merge(a, b, { value : 'merged' }) as object;
		expect(merged).toBeInstanceOf(A);
		expect(getProps(merged)).toHaveProperty('__type__', getProps(a)?.__type__);
		expect(getProps(merged)).not.toHaveProperty('__type__', getProps(b)?.__type__);
		expect(x1).toBeInstanceOf(X1);
	});

	it('async pending and resolved instances have exact brands and name metadata', async () => {
		const ca = createTypesCollection();
		const cb = createTypesCollection();
		const A = ca.define('JestAsyncIdentity', async function (this: { done?: boolean }) {
			await new Promise((resolve) => setTimeout(resolve, 2));
			this.done = true;
			return this;
		});
		const B = cb.define('JestAsyncIdentity', async function (this: { done?: boolean }) { return this; });
		const pending = new A() as Promise<object> & Record<symbol, string>;
		expect(pending[SymbolConstructorName]).toBe('JestAsyncIdentity');
		expect(pending).toBeInstanceOf(A);
		expect(pending).not.toBeInstanceOf(B);
		const a = await pending;
		const b = await new B();
		expect(a).toBeInstanceOf(A);
		expect(a).not.toBeInstanceOf(B);
		expect(b).toBeInstanceOf(B);
		expect(b).not.toBeInstanceOf(A);
	});

	it('errored instances and custom constructors carry their type brands', () => {
		const ca = createTypesCollection();
		const cb = createTypesCollection();
		const Bad = ca.define('JestBadIdentity', function () { throw new TypeError('bad'); });
		const Cousin = cb.define('JestBadIdentity', function () {});
		let thrown: unknown;
		try { new Bad(); } catch (error) { thrown = error; }
		expect(thrown).toBeInstanceOf(Error);
		expect(thrown).toBeInstanceOf(Bad);
		expect(thrown).not.toBeInstanceOf(Cousin);
		expect(String(errors.BASE_MNEMONICA_ERROR.name)).toBe('BASE_MNEMONICA_ERROR');

		const mc = require('./createInstanceModificator200XthWay');
		const c = createTypesCollection();
		const CustomType = c.define('JestCustomBrandType', function (this: { ok: boolean }) { this.ok = true; }, mc);
		expect(new CustomType()).toBeInstanceOf(CustomType);
	});

	it('covers the non-blocking postProcessing return and internal name checker', () => {
		class CustomError extends Error { }
		Object.defineProperty(CustomError, SymbolConstructorName, { value : 'CustomError' });
		const fake = {
			inheritedInstance : new CustomError('non-blocking'),
			stack : [],
			type : {
				isSubType : true,
				config : { strictChain : true, blockErrors : false },
			},
		};
		const postProcessing = require('../src/api/types/InstanceCreator')
			.InstanceCreator.prototype.postProcessing as (this: object) => void;
		expect(postProcessing.call(fake)).toBeUndefined();

		const TypesUtils = require('../src/api/utils').default;
		const checker = TypesUtils.getNameTypeChecker('Target') as (value: object) => boolean;
		const symbolProxy = new Proxy({}, {
			get (target, prop) {
				if (prop === 'constructor') return function Target () {};
				return Reflect.get(target, prop);
			},
			getPrototypeOf () { return null; },
		});
		const promise = Promise.resolve() as Promise<unknown> & Record<symbol, string>;
		Object.defineProperty(promise, SymbolConstructorName, { value : 'Target' });
		const targetInstance = new (class Target { })();
		expect(checker(null as unknown as object)).toBe(false);
		expect(checker(Object.create(null))).toBe(false);
		expect(checker(symbolProxy)).toBe(false);
		expect(checker(promise)).toBe(true);
		expect(checker(targetInstance)).toBe(true);
		expect(checker({})).toBe(false);
	});
});
