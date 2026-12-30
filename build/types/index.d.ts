import type { TypeRegistry } from '../index';
import type { constants } from '../constants';
export type IDEF<T, Args extends unknown[] = unknown[]> = {
    new (...args: Args): T;
} | {
    (this: T, ...args: Args): void;
};
export type AsyncIDEF<T, Args extends unknown[] = unknown[]> = {
    (this: T, ...args: Args): PromiseLike<unknown>;
} | {
    new (...args: Args): PromiseLike<T>;
};
export type CtorParameter<T, Args extends unknown[] = never[]> = {
    new (...args: Args): T;
};
export type LazyDef<T, Args extends unknown[] = unknown[]> = () => IDEF<T, Args>;
export interface DefineCallable extends CallableFunction {
    (...args: never[]): unknown;
}
export interface DefineNewable extends NewableFunction {
    new (...args: never[]): object;
}
export type DefineNewableOrCallable = DefineNewable | DefineCallable;
export interface InstanceConstructor extends NewableFunction {
}
export type ErrorMessageKey = 'BASE_ERROR_MESSAGE' | 'HANDLER_MUST_BE_A_FUNCTION' | 'WRONG_TYPE_DEFINITION' | 'WRONG_INSTANCE_INVOCATION' | 'WRONG_MODIFICATION_PATTERN' | 'ALREADY_DECLARED' | 'WRONG_ARGUMENTS_USED' | 'WRONG_HOOK_TYPE' | 'MISSING_HOOK_CALLBACK' | 'MISSING_CALLBACK_ARGUMENT' | 'OPTIONS_ERROR' | 'WRONG_STACK_CLEANER' | 'TYPENAME_MUST_BE_A_STRING';
export type ErrorMessages = Record<ErrorMessageKey, string>;
export interface MnemonicaErrorConstructor extends NewableFunction {
    new (addition?: string, stack?: string[]): MnemonicaError;
    readonly prototype: MnemonicaError;
}
export type MnemonicaError = Error;
export interface ErrorProps {
    args?: unknown[];
    originalError?: Error;
    instance?: object;
    exceptionReason?: unknown;
    reasons?: unknown[];
    surplus?: unknown[];
    error?: unknown;
}
export type CreationError<T extends object> = (T & Error) | Error;
export interface _Internal_TC_<ConstructorInstance extends object, Args extends unknown[] = unknown[]> {
    new (...args: Args): ConstructorInstance;
    (this: ConstructorInstance, ...args: Args): ConstructorInstance;
    readonly prototype: ConstructorInstance & {
        readonly constructor: _Internal_TC_<ConstructorInstance, Args>;
    };
}
export type TypeConstructor<ConstructorInstance extends object> = _Internal_TC_<ConstructorInstance>;
export interface TypeConstructorBase {
    new (...args: unknown[]): object;
}
export type AnyConstructor = new (...args: never[]) => unknown;
export type Constructor<T = object> = new (...args: never[]) => T;
export type ConstructorName<T extends Constructor<object>> = T extends {
    name: infer N;
} ? N extends string ? N : string : string;
export interface AnyHookCallback extends CallableFunction {
    (...args: never[]): unknown;
}
export interface ThrowModificationError extends CallableFunction {
    (error: Error): void;
}
export interface hook extends CallableFunction {
    (opts: deliveredHookOpts): unknown;
}
export interface FlowChecker extends CallableFunction {
    (opts: object): unknown;
}
export type hooksTypes = 'preCreation' | 'postCreation' | 'creationError';
export type hookName = hooksTypes | 'pre' | 'post' | 'error';
export type hooksOpts<P = object, T = P> = {
    TypeName: string;
    type: TypeDef;
    args: unknown[];
    existentInstance: P;
    inheritedInstance?: T;
    creator?: {
        throwModificationError(error: Error): void;
    };
};
export type deliveredHookOpts<P = object, T = P> = {
    TypeName: string;
    type: TypeDef;
    args: unknown[];
    existentInstance: P;
    inheritedInstance?: T;
    throwModificationError?: ThrowModificationError;
};
export type typedHookOpts<HT extends hookName, P extends object, T extends object> = HT extends 'preCreation' | 'pre' ? {
    TypeName: string;
    type: TypeDef;
    args: unknown[];
    existentInstance: P;
} : {
    TypeName: string;
    type: TypeDef;
    args: unknown[];
    existentInstance: P;
    inheritedInstance: T;
    throwModificationError: ThrowModificationError;
};
export interface typedHook<HT extends hookName, P extends object = object, T extends object = object> extends CallableFunction {
    (opts: typedHookOpts<HT, P, T>): unknown;
}
export interface HookMethods<P extends object = object, T extends object = object> {
    registerHook<HT extends hookName>(hookType: HT, cb: typedHook<HT, P, T>): void;
    unregisterHook(hookType: hookName, cb: AnyHookCallback): boolean;
    on<HT extends hookName>(hookType: HT, cb: typedHook<HT, P, T>): void;
    off(hookType: hookName, cb: AnyHookCallback): boolean;
}
export type HookableConstructor<T extends object> = Constructor<T | PromiseLike<T>> & {
    registerHook(hookType: hookName, cb: AnyHookCallback): void;
};
export interface Hookable extends HookMethods {
    hooks: Record<string, Set<hook>>;
    invokeHook(hookType: hooksTypes, opts: hooksOpts): Set<unknown>;
    registerFlowChecker(cb: FlowChecker): void;
}
export interface AddPropsCallback extends CallableFunction {
    (proto: object): void;
}
export interface ModificationConstructor extends CallableFunction {
    (this: object, ModificatorType: MnemonicaConstructor, ModificatorTypePrototype: object, _addProps: AddPropsCallback): MnemonicaConstructor;
}
export interface ModificationConstructorFactory extends CallableFunction {
    (): ModificationConstructor;
}
export interface MnemonicaConstructorFactory extends CallableFunction {
    (): MnemonicaConstructor;
}
export interface StackBoundary extends CallableFunction {
}
export interface WrappableMethod extends CallableFunction {
}
export type constructorOptions = {
    ModificationConstructor?: ModificationConstructorFactory;
    strictChain?: boolean;
    blockErrors?: boolean;
    submitStack?: boolean;
    unchain?: boolean;
};
export type DefineConfig = constructorOptions | boolean | ModificationConstructorFactory;
export type NoHandlerConfig = constructorOptions | boolean;
export type TypeConfig = constructorOptions & {
    asClass: boolean;
};
export type SubtypesMap = Map<string, TypeClass>;
export type TypeDef = {
    TypeName: string;
    proto: object;
    isSubType: boolean;
    subtypes: SubtypesMap;
    collection: CollectionDef;
    config: TypeConfig;
    parentType?: TypeDef;
    constructHandler: MnemonicaConstructorFactory;
    title: string;
    hooks: Record<string, Set<hook>>;
    invokeHook: (hookType: hooksTypes, opts: hooksOpts) => Set<unknown>;
    prototype: unknown;
    stack?: string;
    [Symbol.hasInstance]: (instance: object) => boolean;
};
export interface CollectionLookup extends CallableFunction {
    (this: unknown, TypeNestedPath: string): TypeClass | undefined;
}
export type CollectionConfig = {
    name: string;
    [key: string]: unknown;
};
export type CollectionDef = Hookable & {
    define: TypeAbsorber;
    lookup: CollectionLookup;
    subtypes: SubtypesMap;
    [key: string]: unknown;
} & {
    [K in typeof constants.SymbolConfig]: CollectionConfig;
};
export interface ThenSpec {
    subtype: object;
    args: unknown[];
    name?: string;
}
export interface InstanceCreatorContext {
    type: TypeDef;
    TypeName: string;
    existentInstance: object;
    args: unknown[];
    ModificationConstructor: ModificationConstructor;
    ModificatorType: MnemonicaConstructor;
    InstanceModificator: MnemonicaConstructor;
    inheritedInstance: object | Promise<object>;
    config: TypeConfig;
    proto: object;
    __proto_proto__?: object;
    stack?: string[];
    lazyFailed?: boolean;
    lazyError?: unknown;
    postHooksFired?: boolean;
    getExistentAsyncStack(existentInstance: object): unknown;
    postProcessing(continuationOf?: TypeDef): void;
    makeAwaiter(type: TypeDef, then?: ThenSpec): Promise<object>;
    addThen(then: ThenSpec): void;
    invokePreHooks(): void;
    invokePostHooks(): {
        type: Set<unknown>;
        collection: Set<unknown>;
    };
    throwModificationError(error: MnemonicaError): void;
}
export type InstanceInternalProps = {
    __proto_proto__: object;
    __args__: unknown[];
    __collection__: CollectionDef;
    __subtypes__: Map<string, object>;
    __type__: TypeDef;
    __parent__: object;
    __stack__?: string;
    __creator__: InstanceCreatorContext;
    __timestamp__: number;
};
export type Props = InstanceInternalProps & {
    __self__: InstanceInternalProps;
    [key: string]: unknown;
};
export interface MnemonicaConstructor extends NewableFunction {
    new (...args: unknown[]): object;
    [key: symbol]: unknown;
}
export interface TypeDescriptorDefine extends CallableFunction {
    (TypeOrTypeName: string | DefineNewableOrCallable, constructHandlerOrConfig?: DefineNewableOrCallable | object | boolean, config?: object | boolean): TypeClass;
}
export interface TypeDescriptorLazy extends CallableFunction {
    (TypeName: string, getter: LazyDef<object>, config?: object | boolean): TypeClass;
}
export interface TypeDescriptorLookup extends CallableFunction {
    (TypeNestedPath: string): TypeClass | undefined;
}
export type TypeDescriptorInstance = {
    define: TypeDescriptorDefine;
    lazy: TypeDescriptorLazy;
    decorate: (config?: DefineConfig) => <U extends Constructor<object>>(cstr: U) => DecoratedClass<U>;
    lookup: TypeDescriptorLookup;
    subtypes: Map<string, object>;
    TypeName: string;
    collection: CollectionDef;
};
export interface LookupSource {
    lookup(path: string): TypeClass | undefined;
}
export type InstanceOfTypeRegistry<K extends keyof TypeRegistry> = TypeRegistry[K] extends new (...args: never[]) => infer R ? R : never;
export type LiteralKeysOf<T> = keyof T extends infer K ? K extends string ? string extends K ? never : K : never : never;
export type AllParentPrefixes<K extends string> = K extends `${infer P}.${string}` ? P | AllParentPrefixes<P> : never;
export type ParentPathOfInstance<T extends object> = {
    [K in LiteralKeysOf<TypeRegistry>]: TypeRegistry[K] extends new (...args: never[]) => infer R ? T extends R ? AllParentPrefixes<K> : never : never;
}[LiteralKeysOf<TypeRegistry>];
export type GlobalRegistry = TypeRegistry & Record<string, TypeConstructorBase>;
export type ExtractConstructorInstance<C> = C extends {
    new (...args: never[]): infer I;
} ? Awaited<I> extends object ? Awaited<I> : object : object;
export type ConstructResult<C, NewInstance extends object> = C extends {
    new (...args: never[]): PromiseLike<unknown>;
} ? Promise<NewInstance> : NewInstance;
export type SubTypeConstructors<Registry extends object, Path extends string> = {
    [K in keyof Registry as K extends `${Path}.${infer Child}` ? Child : never]: LookedUpConstructor<Registry, K & string, true>;
};
export type ReplaceConstructorInstance<C, NewInstance extends object, CallConstructs extends boolean = false> = C extends {
    new (...args: infer A): unknown;
} ? {
    new (...args: A): ConstructResult<C, NewInstance>;
    readonly prototype: NewInstance & {
        readonly constructor: ReplaceConstructorInstance<C, NewInstance, CallConstructs>;
    };
} & ReplacedCallSignature<C, NewInstance, CallConstructs> & Omit<C, 'prototype' | 'lookup'> : never;
export type ReplacedCallSignature<C, NewInstance extends object, CallConstructs extends boolean> = C extends {
    (...args: infer A): unknown;
} ? CallConstructs extends true ? {
    (...args: A): ConstructResult<C, NewInstance>;
} : {
    (this: NewInstance, ...args: A): ConstructResult<C, NewInstance>;
} : unknown;
declare const InstancePathKey: unique symbol;
export type InstancePathMark<Path extends string> = {
    readonly [InstancePathKey]?: Path;
};
export type WithSubTypes<Instance extends object, Registry extends object, Path extends string> = Instance & SubTypeConstructors<Registry, Path> & InstancePathMark<Path>;
export type AugmentedConstructor<Registry extends object, Path extends keyof Registry & string, CallConstructs extends boolean = false> = ReplaceConstructorInstance<Registry[Path], LookedUpInstance<Registry, Path>, CallConstructs>;
export type LookedUpInstance<Registry extends object, Path extends string> = WithSubTypes<ExtractConstructorInstance<Registry[Path & keyof Registry]>, Registry, Path>;
declare const TypePathKey: unique symbol;
export type TypePathMark<Path extends string> = {
    readonly [TypePathKey]?: Path;
};
type AncestorPathPrefixes<K extends string, Prefix extends string = ''> = K extends `${infer Head}.${infer Tail}` ? (Prefix extends '' ? Head : `${Prefix}.${Head}`) | AncestorPathPrefixes<Tail, Prefix extends '' ? Head : `${Prefix}.${Head}`> : never;
export type RunEntityConstraint<C, E extends object> = C extends TypePathMark<infer P> ? P extends string ? P extends `${string}.${string}` ? E extends InstancePathMark<AncestorPathPrefixes<P>> ? object : never : object : object : object;
export type LookedUpConstructor<Registry extends object, Path extends keyof Registry & string, CallConstructs extends boolean = false> = TypePathMark<Path> & RegistryHolderBase<Registry, ExtractConstructorInstance<Registry[Path]>, Path> & AugmentedConstructor<Registry, Path, CallConstructs> & {
    lookup: NestedTypeLookup<Registry, Path>;
};
export type WithHookRegister<C> = C extends {
    registerHook: AnyHookCallback;
} ? C : C extends {
    new (...args: never[]): infer R;
} ? Awaited<R> extends infer A extends object ? C & HookMethods<object, A> : C : C extends {
    (...args: never[]): infer R;
} ? R extends object ? C & HookMethods<object, R> : C : C;
export type FreeLookupResult<K extends keyof TypeRegistry> = TypeRegistry[K] extends {
    define: unknown;
} ? LookedUpConstructor<TypeRegistry, K & string> : WithHookRegister<TypeRegistry[K]>;
export type LookupResult<Registry extends object, Path extends keyof Registry & string> = Registry[Path] extends AnyConstructor ? LookedUpConstructor<Registry, Path> : never;
export interface TypeLookup<T extends object = GlobalRegistry> extends CallableFunction {
    <const K extends keyof T & string>(this: unknown, TypeNestedPath: K): LookedUpConstructor<T, K>;
    (this: unknown, TypeNestedPath: string): TypeClass | undefined;
}
export type RegistryOf<T> = T extends IDefinitorInstance<object, InstanceResult<object>, infer Registry, string, object, never[], object> ? Registry : T extends TypesCollection<infer Registry, object, string> ? Registry : T extends MnemonicaModule<infer Registry> ? Registry : never;
export type RelativeKeys<Registry extends object, Path extends string> = Path extends '' ? keyof Registry & string : (keyof Registry extends infer K ? K extends `${Path}.${infer Child}` ? Child : never : never);
export type NestedTypeLookup<Registry extends object, Path extends string = ''> = (Path extends '' ? {
    <const K extends keyof Registry & string>(this: unknown, TypeNestedPath: K): LookedUpConstructor<Registry, K>;
} : {
    <const K extends RelativeKeys<Registry, Path> & string>(this: unknown, TypeNestedPath: K): LookedUpConstructor<Registry, Extract<keyof Registry & string, `${Path}.${K}`>>;
}) & {
    (this: unknown, TypeNestedPath: string): TypeClass | undefined;
};
export interface RegistryEntry<F extends object, Path extends string = '', Parent extends object = object, Args extends unknown[] = unknown[]> extends _Internal_TC_<F, Args>, RegistryHolderBase<{}, F, Path>, HookMethods<Parent, F> {
}
export interface AsyncRegistryEntry<F extends object, Path extends string = '', Parent extends object = object, Args extends unknown[] = unknown[]> extends RegistryHolderBase<{}, F, Path>, HookMethods<Parent, F> {
    new (...args: Args): Promise<F>;
    (this: F, ...args: Args): Promise<F>;
    readonly prototype: F & {
        readonly constructor: AsyncRegistryEntry<F, Path, Parent, Args>;
    };
}
export type ChildPathOf<Path extends string, Name extends string> = Path extends '' ? Name : `${Path}.${Name}`;
export interface RegistryHolderBase<T extends object = {}, Parent extends object = object, Path extends string = ''> {
    define<N extends object, Args extends unknown[] = unknown[], F extends Proto<Parent, N> = Proto<Parent, N>>(this: RegistryHolderBase<T, Parent, Path>, constructHandler: (this: N, ...args: Args) => never, config?: DefineConfig): IDefinitorInstance<F, InstanceResult<F>, T, never, Parent, Args>;
    define<N extends object, Args extends unknown[] = unknown[], F extends Proto<Parent, N> = Proto<Parent, N>>(this: RegistryHolderBase<T, Parent, Path>, constructHandler: AsyncIDEF<N, Args>, config?: DefineConfig): IDefinitorInstance<F, InstanceResult<F>, T, never, Parent, Args, Promise<InstanceResult<F>>>;
    define<N extends object, Args extends unknown[] = unknown[], F extends Proto<Parent, N> = Proto<Parent, N>>(this: RegistryHolderBase<T, Parent, Path>, constructHandler: IDEF<N, Args>, config?: DefineConfig): IDefinitorInstance<F, InstanceResult<F>, T, never, Parent, Args>;
    define<N extends object, F extends Proto<Parent, N> = Proto<Parent, N>>(this: RegistryHolderBase<T, Parent, Path>, constructHandler: DefineNewableOrCallable, config?: DefineConfig): IDefinitorInstance<F, InstanceResult<F>, T, never, Parent>;
    define<const Name extends string, N extends object, Args extends unknown[] = unknown[], F extends Proto<Parent, N> = Proto<Parent, N>, ChildPath extends string = ChildPathOf<Path, Name>>(this: RegistryHolderBase<T, Parent, Path>, TypeName: Name, constructHandler: (this: N, ...args: Args) => never, config?: DefineConfig): IDefinitorInstance<F, InstanceResult<F>, T & Record<ChildPath, RegistryEntry<F, ChildPath, Parent, Args>>, ChildPath, Parent, Args>;
    define<const Name extends string, N extends object, Args extends unknown[] = unknown[], F extends Proto<Parent, N> = Proto<Parent, N>, ChildPath extends string = ChildPathOf<Path, Name>>(this: RegistryHolderBase<T, Parent, Path>, TypeName: Name, constructHandler: AsyncIDEF<N, Args>, config?: DefineConfig): IDefinitorInstance<F, InstanceResult<F>, T & Record<ChildPath, AsyncRegistryEntry<F, ChildPath, Parent, Args>>, ChildPath, Parent, Args, Promise<InstanceResult<F>>>;
    define<const Name extends string, N extends object, Args extends unknown[] = unknown[], F extends Proto<Parent, N> = Proto<Parent, N>, ChildPath extends string = ChildPathOf<Path, Name>>(this: RegistryHolderBase<T, Parent, Path>, TypeName: Name, constructHandler: IDEF<N, Args> | undefined, config?: DefineConfig): IDefinitorInstance<F, InstanceResult<F>, T & Record<ChildPath, RegistryEntry<F, ChildPath, Parent, Args>>, ChildPath, Parent, Args>;
    define<const Name extends string, N extends object, Args extends unknown[] = unknown[], F extends Proto<Parent, N> = Proto<Parent, N>, ChildPath extends string = ChildPathOf<Path, Name>>(this: RegistryHolderBase<T, Parent, Path>, TypeName: Name, config?: NoHandlerConfig): IDefinitorInstance<F, InstanceResult<F>, T & Record<ChildPath, RegistryEntry<F, ChildPath, Parent, Args>>, ChildPath, Parent, Args>;
    lazy<const Name extends string, N extends object, Args extends unknown[], F extends Proto<Parent, N> = Proto<Parent, N>, ChildPath extends string = ChildPathOf<Path, Name>>(this: RegistryHolderBase<T, Parent, Path>, TypeName: Name, getter: () => (this: N, ...args: Args) => never, config?: DefineConfig): IDefinitorInstance<F, InstanceResult<F>, T & Record<ChildPath, RegistryEntry<F, ChildPath, Parent, Args>>, ChildPath, Parent, Args>;
    lazy<const Name extends string, N extends object, Args extends unknown[], F extends Proto<Parent, N> = Proto<Parent, N>, ChildPath extends string = ChildPathOf<Path, Name>>(this: RegistryHolderBase<T, Parent, Path>, TypeName: Name, getter: () => AsyncIDEF<N, Args>, config?: DefineConfig): IDefinitorInstance<F, InstanceResult<F>, T & Record<ChildPath, AsyncRegistryEntry<F, ChildPath, Parent, Args>>, ChildPath, Parent, Args, Promise<InstanceResult<F>>>;
    lazy<const Name extends string, N extends object, Args extends unknown[], F extends Proto<Parent, N> = Proto<Parent, N>, ChildPath extends string = ChildPathOf<Path, Name>>(this: RegistryHolderBase<T, Parent, Path>, TypeName: Name, getter: LazyDef<N, Args>, config?: DefineConfig): IDefinitorInstance<F, InstanceResult<F>, T & Record<ChildPath, RegistryEntry<F, ChildPath, Parent, Args>>, ChildPath, Parent, Args>;
}
export interface RegistryHolder<T extends object = {}, Parent extends object = object, Path extends string = ''> extends RegistryHolderBase<T, Parent, Path> {
    lookup: NestedTypeLookup<T, Path>;
}
export interface IDefinitorInstance<N extends object, R extends InstanceResult<N> = InstanceResult<N>, Registry extends object = GlobalRegistry, Path extends string = '', Parent extends object = object, Args extends unknown[] = unknown[], New extends object = R> extends RegistryHolderBase<Registry, N, Path>, HookMethods<Parent, N> {
    TypeName: string;
    prototype: N;
    new (...args: Args): New;
    (...args: unknown[]): IDefinitorInstance<R>;
    lookup: TypeLookup<Registry>;
    decorate: (config?: DefineConfig) => <U extends Constructor<object>>(cstr: U) => DecoratedClass<U, Registry>;
    subtypes: SubtypesMap;
    __type__?: TypeDef;
    collection?: CollectionDef;
}
export interface TypeAbsorber extends CallableFunction {
    <T extends object, Args extends unknown[] = unknown[]>(this: unknown, TypeName: string, constructHandler: (this: T, ...args: Args) => never, config?: DefineConfig): IDefinitorInstance<T, InstanceResult<T>, GlobalRegistry, '', object, Args>;
    <T extends object, Args extends unknown[] = unknown[]>(this: unknown, TypeName: string, constructHandler: AsyncIDEF<T, Args>, config?: DefineConfig): IDefinitorInstance<T, InstanceResult<T>, GlobalRegistry, '', object, Args, Promise<InstanceResult<T>>>;
    <T extends object, Args extends unknown[] = unknown[]>(this: unknown, TypeName: string, constructHandler: IDEF<T, Args> | undefined, config?: DefineConfig): IDefinitorInstance<T, InstanceResult<T>, GlobalRegistry, '', object, Args>;
    <T extends object>(this: unknown, TypeName: string, constructHandler: DefineNewableOrCallable, config?: DefineConfig): IDefinitorInstance<T>;
    <T extends object, Args extends unknown[] = unknown[]>(this: unknown, TypeName: string, config?: NoHandlerConfig): IDefinitorInstance<T, InstanceResult<T>, GlobalRegistry, '', object, Args>;
    <T extends object, Args extends unknown[] = unknown[]>(this: unknown, constructHandler: (this: T, ...args: Args) => never, config?: DefineConfig): IDefinitorInstance<T, InstanceResult<T>, GlobalRegistry, '', object, Args>;
    <T extends object, Args extends unknown[] = unknown[]>(this: unknown, constructHandler: AsyncIDEF<T, Args>, config?: DefineConfig): IDefinitorInstance<T, InstanceResult<T>, GlobalRegistry, '', object, Args, Promise<InstanceResult<T>>>;
    <T extends object, Args extends unknown[] = unknown[]>(this: unknown, constructHandler: IDEF<T, Args>, config?: DefineConfig): IDefinitorInstance<T, InstanceResult<T>, GlobalRegistry, '', object, Args>;
    <T extends object>(this: unknown, constructHandler: DefineNewableOrCallable, config?: DefineConfig): IDefinitorInstance<T>;
}
export interface LazyAbsorber extends CallableFunction {
    <T extends object, Args extends unknown[] = unknown[]>(this: unknown, TypeName: string, getter: LazyDef<T, Args>, config?: DefineConfig): IDefinitorInstance<T, InstanceResult<T>, GlobalRegistry, '', object, Args>;
}
export interface TypesCollection<T extends object = {}, Parent extends object = object, Path extends string = ''> extends RegistryHolder<T, Parent, Path>, Hookable {
    subtypes: SubtypesMap;
    decorate(config?: DefineConfig): <U extends Constructor<object>>(cstr: U) => DecoratedClass<U, T & Record<ConstructorName<U>, RegistryEntry<InstanceType<U>, ConstructorName<U>>>>;
    [key: string]: unknown;
}
export type CreateTypesCollectionFunction = <T extends object = {}, Parent extends object = object>(config?: constructorOptions) => TypesCollection<T, Parent>;
export type TypeClass = IDefinitorInstance<object>;
export type DecoratedClass<T extends Constructor<object>, Registry extends object = TypeRegistry> = T & Omit<IDefinitorInstance<InstanceType<T>, InstanceType<T>, Registry, ConstructorName<T>>, 'define' | 'lookup'> & (<U extends Constructor<object>>(target: U) => DecoratedClass<U, Registry>) & {
    define: TypeAbsorber;
    lookup: TypeLookup<Registry>;
};
export type PropsType = Record<string, unknown>;
export interface UtilFunction extends CallableFunction {
    (...args: never[]): unknown;
}
export interface ForkInvoker<T extends object> extends CallableFunction {
    (this: object | void, ...forkArgs: unknown[]): T;
}
export type Proto<P extends object, T extends object> = [
    Exclude<keyof P, keyof T>
] extends [never] ? T : T & Pick<P, Exclude<keyof P, keyof T>>;
type WithoutInstancePathMark<T> = {
    [key in keyof T as key extends typeof InstancePathKey ? never : key]: T[key];
};
export type ProtoFlat<P extends object, T extends object, L extends Exclude<keyof P, keyof T> = Exclude<keyof P, keyof T>> = WithoutInstancePathMark<{
    [key in keyof T]: T[key];
} & {
    [key in L]: P[key];
}>;
export type MnemonicaInstanceMethodKeys = 'extract' | 'pick' | 'parent' | 'clone' | 'fork' | 'exception' | 'sibling';
export type Extracted<T extends object> = {
    [K in keyof T as K extends string ? (K extends MnemonicaInstanceMethodKeys ? never : K) : never]: T[K];
} & {};
export type Parsed<T extends object> = {
    name: string;
    props: Extracted<T>;
    self: T;
    proto: object;
    joint: Record<string, unknown>;
    parent: object | null;
};
export interface EmptyParsed {
    name: undefined;
    props: {};
    self: null;
    proto: undefined;
    joint: {};
    parent: undefined;
}
export interface SiblingAccessor {
    (SiblingTypeName: string): TypeClass | undefined;
    [key: string]: TypeClass | undefined;
}
export interface MnemonicaInstance<T extends object = object> {
    extract(): Extracted<T>;
    pick<K extends keyof T>(...keys: (K | K[])[]): {
        [P in K]: T[P];
    } & {};
    pick(...keys: string[]): Record<string, unknown>;
    parent(): object | undefined;
    parent<K extends ParentPathOfInstance<this> & string>(constructorLookupPath: K): InstanceOfTypeRegistry<K> | undefined;
    parent(constructorLookupPath: string): object | undefined;
    readonly clone: this;
    fork(...forkArgs: unknown[]): this;
    exception(error: Error, ...args: unknown[]): Error;
    readonly sibling: SiblingAccessor;
}
export type InstanceResult<N extends object> = {
    [K in keyof N]: N[K];
};
export type Merge<E extends object, T extends object> = {
    [K in keyof T | keyof E as K extends MnemonicaInstanceMethodKeys ? never : K]: K extends keyof T ? T[K] : E[K & keyof E];
};
export type NotAny<C> = 0 extends (1 & C) ? never : unknown;
export interface ApplyFunction extends CallableFunction {
    <E extends object, C extends Constructor<PromiseLike<object>>>(entity: E & RunEntityConstraint<C, NoInfer<E>>, Constructor: C & NotAny<C>, ...[args]: [] extends ConstructorParameters<C> ? [args?: ConstructorParameters<C>] : [args: ConstructorParameters<C>]): Promise<InstanceResult<Merge<E, Awaited<InstanceType<C>>>>>;
    <E extends object, C extends Constructor<object>>(entity: E & RunEntityConstraint<C, NoInfer<E>>, Constructor: C & NotAny<C>, ...[args]: [] extends ConstructorParameters<C> ? [args?: ConstructorParameters<C>] : [args: ConstructorParameters<C>]): InstanceResult<Merge<E, InstanceType<C>>>;
}
export interface CallFunction extends CallableFunction {
    <E extends object, C extends Constructor<PromiseLike<object>>>(entity: E & RunEntityConstraint<C, NoInfer<E>>, Constructor: C & NotAny<C>, ...args: ConstructorParameters<C>): Promise<InstanceResult<Merge<E, Awaited<InstanceType<C>>>>>;
    <E extends object, C extends Constructor<object>>(entity: E & RunEntityConstraint<C, NoInfer<E>>, Constructor: C & NotAny<C>, ...args: ConstructorParameters<C>): InstanceResult<Merge<E, InstanceType<C>>>;
}
export interface BindFunction extends CallableFunction {
    <E extends object, C extends Constructor<PromiseLike<object>>>(entity: E & RunEntityConstraint<C, NoInfer<E>>, Constructor: C & NotAny<C>): (...args: ConstructorParameters<C>) => Promise<InstanceResult<Merge<E, Awaited<InstanceType<C>>>>>;
    <E extends object, C extends Constructor<object>>(entity: E & RunEntityConstraint<C, NoInfer<E>>, Constructor: C & NotAny<C>): (...args: ConstructorParameters<C>) => InstanceResult<Merge<E, InstanceType<C>>>;
}
export interface UtilsCollection {
    extract<T extends object>(instance: T): Extracted<T>;
    pick<T extends object, K extends keyof T>(instance: T, ...args: (K | K[])[]): {
        [P in K]: T[P];
    } & {};
    pick<T extends object>(instance: T, ...args: (string | string[])[]): Record<string, unknown>;
    clone<T extends object>(instance: T): T;
    fork<T extends object>(instance: T): ForkInvoker<T>;
    sibling(instance: object): SiblingAccessor;
    instanceof(instance: unknown, Constructor: unknown): boolean;
    collectConstructors(instance: object, asSequence: true): string[];
    collectConstructors(instance: object, asSequence?: false): Record<string, boolean>;
    collectConstructors(instance: object, asSequence?: boolean): string[] | Record<string, boolean>;
    merge<A extends object, B extends object>(a: A, b: B, ...args: unknown[]): InstanceResult<Merge<B, A>>;
    parse<T extends object>(self: T): Parsed<T>;
    parse(self: null): EmptyParsed;
    deepParse<T extends object>(instance: T): Array<Parsed<T>>;
    lineage(instances: object[], options?: LineageOptions): LineageGraph;
    parent<T extends object>(instance: T): object | null;
    parent<T extends object, K extends ParentPathOfInstance<T> & string>(instance: T, path: K): InstanceOfTypeRegistry<K> | undefined;
    parent<T extends object>(instance: T, path: string): object | undefined;
    toJSON<T extends object>(instance: T): string;
    [key: string]: UtilFunction;
}
export type LineageValue = null | boolean | string | number | LineageValue[] | {
    $ref: string;
} | {
    '$mnemonica': 'unsupported';
    kind: string;
} | {
    [key: string]: LineageValue;
};
export interface LineageTypeRef {
    collection: string;
    path: string;
}
export interface LineageNode {
    type: LineageTypeRef;
    own: {
        [key: string]: LineageValue;
    };
    parent: string | null;
    args?: LineageValue;
    props?: {
        [key: string]: LineageValue;
    };
}
export interface LineageGraph {
    version: '1';
    heads: string[];
    nodes: {
        [id: string]: LineageNode;
    };
}
export interface LineageOptions {
    args?: boolean;
    props?: string[];
}
export interface MnemonicaModule<Registry extends object = {}> extends RegistryHolder<Registry, object> {
    apply: ApplyFunction;
    call: CallFunction;
    bind: BindFunction;
    decorate: <T extends Constructor<object> | NoHandlerConfig | undefined = undefined>(target?: T, config?: DefineConfig) => <U extends Constructor<object>>(cstr: U) => DecoratedClass<U, Registry>;
    registerHook: <T extends object, HT extends hookName = hooksTypes>(Constructor: HookableConstructor<T>, hookType: HT, cb: typedHook<HT, object, T>) => void;
    unregisterHook: (Constructor: Pick<HookMethods, 'unregisterHook'>, hookType: hookName, cb: AnyHookCallback) => boolean;
    defaultTypes: TypesCollection<Registry>;
    BASE_MNEMONICA_ERROR: MnemonicaErrorConstructor;
    WRONG_TYPE_DEFINITION: MnemonicaErrorConstructor;
    WRONG_INSTANCE_INVOCATION: MnemonicaErrorConstructor;
    WRONG_MODIFICATION_PATTERN: MnemonicaErrorConstructor;
    ALREADY_DECLARED: MnemonicaErrorConstructor;
    WRONG_ARGUMENTS_USED: MnemonicaErrorConstructor;
    WRONG_HOOK_TYPE: MnemonicaErrorConstructor;
    MISSING_CALLBACK_ARGUMENT: MnemonicaErrorConstructor;
    MISSING_HOOK_CALLBACK: MnemonicaErrorConstructor;
    TYPENAME_MUST_BE_A_STRING: MnemonicaErrorConstructor;
    HANDLER_MUST_BE_A_FUNCTION: MnemonicaErrorConstructor;
    OPTIONS_ERROR: MnemonicaErrorConstructor;
    WRONG_STACK_CLEANER: MnemonicaErrorConstructor;
    defaultOptions: Required<constructorOptions>;
    MNEMONICA: string;
    MNEMOSYNE: string;
    SymbolParentType: symbol;
    SymbolConstructorName: symbol;
    SymbolDefaultTypesCollection: symbol;
    SymbolConfig: symbol;
    TYPE_TITLE_PREFIX: string;
    ErrorMessages: ErrorMessages;
    utils: UtilsCollection;
    getProps: (instance: object) => PropsType | undefined;
    setProps: (instance: object, values: object) => string[] | false;
    findSubTypeFromParent: (instance: object | undefined, subType: string) => object | null;
    isClass: (fn: DefineNewableOrCallable) => boolean;
    createTypesCollection: CreateTypesCollectionFunction;
    [key: string]: unknown;
}
export {};
