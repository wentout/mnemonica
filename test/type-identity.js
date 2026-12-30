'use strict';

const { expect } = require('chai');

const {
	apply,
	call,
	bind,
	createTypesCollection,
	getProps,
	errors,
	SymbolConstructorName,
	utils,
} = require('..');

const makeCousins = () => {
	const collection = createTypesCollection();
	const P1 = collection.define('IdentityP1', function () { this.parentTag = 'P1'; });
	const P2 = collection.define('IdentityP2', function () { this.parentTag = 'P2'; });
	const X1 = P1.define('Shared', function () { this.tag = 'P1.Shared'; });
	const X2 = P2.define('Shared', function () { this.tag = 'P2.Shared'; });
	const result = {
		P1, P2, X1, X2,
		p1 : new P1(),
		p2 : new P2(),
	};
	return result;
};

module.exports = function () {
	describe('exact type identity (descriptor brands)', () => {

		it('instanceof distinguishes same-named cousins and ancestors still match', () => {
			const { P1, P2, X1, X2, p1, p2 } = makeCousins();
			const x1 = new p1.Shared();
			const x2 = new p2.Shared();

			expect(x1).to.be.instanceOf(X1);
			expect(x2).to.be.instanceOf(X2);
			expect(x2).to.not.be.instanceOf(X1);
			expect(x1).to.not.be.instanceOf(X2);
			expect(x1).to.be.instanceOf(p1.Shared);
			expect(x2).to.be.instanceOf(p2.Shared);
			expect(x1).to.not.be.instanceOf(p2.Shared);
			expect(x1).to.be.instanceOf(P1);
			expect(x1).to.not.be.instanceOf(P2);
		});

		it('instanceof distinguishes identical root paths in different collections', () => {
			const ca = createTypesCollection();
			const cb = createTypesCollection();
			const A = ca.define('Widget', function () { this.v = 'A'; });
			const B = cb.define('Widget', function () { this.v = 'B'; });
			const a = new A();
			const b = new B();

			expect(a).to.be.instanceOf(A);
			expect(a).to.not.be.instanceOf(B);
			expect(b).to.not.be.instanceOf(A);
			expect(A[ Symbol.hasInstance ]).to.not.equal(B[ Symbol.hasInstance ]);
		});

		it('instanceof brands do not cross separate module instances', () => {
			const fs = require('fs');
			const Module = require('module');
			const ts = require('typescript');
			const sourcePath = require.resolve('../src/api/types/typeIdentity');
			const code = ts.transpileModule(fs.readFileSync(sourcePath, 'utf8'), {
				compilerOptions : { module : ts.ModuleKind.CommonJS },
			}).outputText;
			const otherModule = new Module('other-type-identity');
			otherModule.paths = module.paths;
			otherModule._compile(code, sourcePath);

			const local = require('../build/api/types/typeIdentity');
			const { X1, p1 } = makeCousins();
			const typeDef = local.getTypeForConstructor(X1);
			const foreignTarget = {};
			otherModule.exports.installTypeBrand(foreignTarget, typeDef);
			const x1 = new p1.Shared();

			expect(otherModule.exports.getTypeBrand(typeDef))
				.to.not.equal(local.getTypeBrand(typeDef));
			expect(foreignTarget).to.not.be.instanceOf(X1);
			expect(utils.instanceof(foreignTarget, X1)).to.equal(false);
			expect(x1 instanceof X1).to.equal(true);
			expect(otherModule.exports.getTypeBrand(typeDef) in x1).to.equal(false);
		});

		it('utils.instanceof checks brands without names when renaming is intentional', () => {
			const identity = require('../build/api/types/typeIdentity');
			const { P1, P2, X1, p1 } = makeCousins();
			const child = new p1.Shared();
			Object.defineProperty(child.constructor, 'name', {
				value        : 'IntentionallyRenamedChild',
				configurable : true,
			});

			// Standard operator is brand + name; the utility is brand only.
			expect(child instanceof X1).to.equal(false);
			expect(utils.instanceof(child, X1)).to.equal(true);
			expect(utils.instanceof(child, P1)).to.equal(true);

			Object.defineProperty(p1.constructor, 'name', {
				value        : 'IntentionallyRenamedParent',
				configurable : true,
			});
			expect(child instanceof P1).to.equal(false);
			expect(utils.instanceof(child, P1)).to.equal(true);
			expect(utils.instanceof(child, P2)).to.equal(false);

			// Non-function targets, plain functions, and non-object values are false.
			const Plain = function Plain () { };
			expect(utils.instanceof(child, null)).to.equal(false);
			expect(utils.instanceof(child, Plain)).to.equal(false);
			expect(utils.instanceof(1, X1)).to.equal(false);
			expect(utils.instanceof(null, X1)).to.equal(false);

			// A function carrying the brand is accepted (brand check itself is type-agnostic).
			const fn = function () { };
			identity.installTypeBrand(fn, identity.getTypeForConstructor(X1));
			expect(utils.instanceof(fn, X1)).to.equal(true);
		});

		it('brand checks reject non-objects and handle derived prototype objects', () => {
			const { X1, p1 } = makeCousins();
			const x1 = new p1.Shared();
			const checker = X1[ Symbol.hasInstance ];
			const derived = Object.create(x1);

			expect(checker(1)).to.equal(false);
			expect(checker(null)).to.equal(false);
			expect(checker(Object.create(null))).to.equal(false);

			const identity = require('../build/api/types/typeIdentity');
			const typeDef = identity.getTypeForConstructor(X1);
			const brandedNoConstructor = Object.create(null);
			identity.installTypeBrand(brandedNoConstructor, typeDef);
			const brandedNullProto = new Proxy({}, {
				get (target, prop) {
					if (prop === 'constructor') return X1;
					const result = Reflect.get(target, prop);
					return result;
				},
				getPrototypeOf () { return null; },
			});
			identity.installTypeBrand(brandedNullProto, typeDef);
			expect(checker(brandedNoConstructor)).to.equal(false);
			expect(checker(brandedNullProto)).to.equal(false);
			expect(checker(x1)).to.equal(true);
			expect(derived instanceof X1).to.equal(true);
		});

		it('apply/call/bind run the passed constructor and honor strict parents', () => {
			const { X1, X2, p1, p2 } = makeCousins();
			const viaApply = apply(p1, X1);
			const viaCall = call(p1, X1);
			const viaBind = bind(p1, X1)();

			expect(viaApply.tag).to.equal('P1.Shared');
			expect(viaCall.tag).to.equal('P1.Shared');
			expect(viaBind.tag).to.equal('P1.Shared');
			expect(getProps(viaApply).__type__).to.equal(getProps(new p1.Shared()).__type__);
			expect(viaApply).to.be.instanceOf(X1);
			expect(viaApply).to.not.be.instanceOf(X2);

			expect(() => apply(p2, X1)).to.throw(errors.WRONG_MODIFICATION_PATTERN);
			expect(() => call(p2, X1)).to.throw(errors.WRONG_MODIFICATION_PATTERN);
			expect(() => bind(p2, X1)()).to.throw(errors.WRONG_MODIFICATION_PATTERN);
		});

		it('apply supports instance-carried subtype functions and non-strict foreign parents', () => {
			const collection = createTypesCollection({ strictChain : false });
			const P1 = collection.define('LooseP1', function () { });
			const P2 = collection.define('LooseP2', function () { });
			const X1 = P1.define('LooseChild', function () { this.tag = 'exact-loose'; });
			const X2 = P2.define('LooseChild', function () { this.tag = 'wrong-loose'; });
			const p1 = new P1();
			const p2 = new P2();

			const carried = apply(p1, p1.LooseChild);
			const loose = apply(p2, X1);
			expect(carried.tag).to.equal('exact-loose');
			expect(loose.tag).to.equal('exact-loose');
			expect(loose).to.be.instanceOf(X1);
			expect(loose).to.not.be.instanceOf(X2);
		});

		it('unregistered constructors and unreachable names reject in $run', () => {
			const { p1, X1 } = makeCousins();
			const Plain = function Plain () { };
			expect(() => apply(p1, Plain)).to.throw(errors.WRONG_MODIFICATION_PATTERN);
			expect(() => apply({}, X1)).to.throw(errors.WRONG_MODIFICATION_PATTERN);
		});

		it('fork without this and merge preserve exact descriptors', () => {
			const { X1, X2, p1, p2 } = makeCousins();
			const x1 = new p1.Shared();
			const x2 = new p2.Shared();
			const forked = require('../build/utils/fork').fork(x2)();
			expect(forked).to.be.instanceOf(X2);
			expect(forked).to.not.be.instanceOf(X1);

			const ca = createTypesCollection();
			const cb = createTypesCollection();
			const A = ca.define('MergeRoot', function (data) { this.value = data.value; });
			const B = cb.define('MergeRoot', function () { });
			const a = new A({ value : 'a' });
			const b = new B();
			const merged = require('../build/utils/merge').merge(a, b, { value : 'merged' });
			expect(merged).to.be.instanceOf(A);
			expect(getProps(merged).__type__).to.equal(getProps(a).__type__);
			expect(getProps(merged).__type__).to.not.equal(getProps(b).__type__);
			expect(x1).to.be.instanceOf(X1);
		});

		it('async pending and resolved instances carry exact brands and name metadata', async () => {
			const ca = createTypesCollection();
			const cb = createTypesCollection();
			const A = ca.define('AsyncIdentity', async function () {
				await new Promise((resolve) => setTimeout(resolve, 2));
				this.done = true;
				return this;
			});
			const B = cb.define('AsyncIdentity', async function () { return this; });
			const pending = new A();
			expect(pending[ SymbolConstructorName ]).to.equal('AsyncIdentity');
			expect(pending).to.be.instanceOf(A);
			expect(pending).to.not.be.instanceOf(B);

			const a = await pending;
			const b = await new B();
			expect(a).to.be.instanceOf(A);
			expect(a).to.not.be.instanceOf(B);
			expect(b).to.be.instanceOf(B);
			expect(b).to.not.be.instanceOf(A);
		});

		it('errored instances carry the failed type brand and base error name', () => {
			const ca = createTypesCollection();
			const cb = createTypesCollection();
			const Bad = ca.define('BadIdentity', function () { throw new TypeError('bad'); });
			const Cousin = cb.define('BadIdentity', function () { });
			let thrown;
			try {
				new Bad();
			} catch (error) {
				thrown = error;
			}
			expect(thrown).to.be.instanceOf(Error);
			expect(thrown).to.be.instanceOf(Bad);
			expect(thrown).to.not.be.instanceOf(Cousin);
			expect(String(errors.BASE_MNEMONICA_ERROR.name)).to.equal('BASE_MNEMONICA_ERROR');
		});

		it('a custom ModificationConstructor memory layer also receives the brand', () => {
			const mc = require('./createInstanceModificator200XthWay');
			const c = createTypesCollection();
			const CustomType = c.define('CustomBrandType', function () { this.ok = true; }, mc);
			const made = new CustomType();
			expect(made.ok).to.equal(true);
			expect(made).to.be.instanceOf(CustomType);
		});

		it('postProcessing early-returns for non-blocking errored inheritance', () => {
			const CustomError = class extends Error { };
			Object.defineProperty(CustomError, SymbolConstructorName, { value : 'CustomError' });
			const error = new CustomError('non-blocking');
			const fake = {
				inheritedInstance : error,
				stack             : [],
				type              : {
					isSubType : true,
					config    : { strictChain : true, blockErrors : false },
				},
			};
			const { postProcessing } = require('../build/api/types/InstanceCreator')
				.InstanceCreator.prototype;
			expect(postProcessing.call(fake)).to.equal(undefined);
		});

		it('internal name checker handles guards, promises, and constructor names', () => {
			const TypesUtils = require('../build/api/utils').default;
			const checker = TypesUtils.getNameTypeChecker('Target');
			const symbolProxy = new Proxy({}, {
				get (target, prop) {
					if (prop === 'constructor') {
						const Target = function Target () {};
						return Target;
					}
					const result = Reflect.get(target, prop);
					return result;
				},
				getPrototypeOf () { return null; },
			});
			const promise = Promise.resolve();
			Object.defineProperty(promise, SymbolConstructorName, { value : 'Target' });
			const targetInstance = new (class Target { })();

			expect(checker(null)).to.equal(false);
			expect(checker(Object.create(null))).to.equal(false);
			expect(checker(symbolProxy)).to.equal(false);
			expect(checker(promise)).to.equal(true);
			expect(checker(targetInstance)).to.equal(true);
			expect(checker({})).to.equal(false);
		});

	});
};
