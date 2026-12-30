import type { InstanceConstructor, MnemonicaConstructor, TypeClass, TypeDef } from '../../types';
export declare const CreationHandler: (this: object & {
    constructor: InstanceConstructor;
}, constructionAnswer: unknown) => unknown;
export type asyncStack = {
    __stack__?: string;
    __type__: {
        isSubType: boolean;
    };
    parent: () => asyncStack;
};
export type parentSub = {
    TypeName: string;
    __type__: {
        subtypes: Map<string, parentSub>;
    };
    __parent__: parentSub;
};
declare const TypesUtils: {
    isClass: (fn: import("../types/compileNewModificatorFunctionBody").ConstructHandler) => fn is import("../types/compileNewModificatorFunctionBody").ConstructHandler & import("../types/compileNewModificatorFunctionBody").ClassConstructHandler;
    checkProto: (proto: unknown) => void;
    getTypeChecker: (type: TypeDef) => (instance: object & {}) => boolean;
    getCachedTypeChecker: (type: TypeDef) => (instance: object & {}) => boolean;
    getNameTypeChecker: (TypeName: string) => (instance: object & {}) => boolean;
    getTypeSplitPath: (path: string) => string[];
    getExistentAsyncStack: (existentInstance: asyncStack) => unknown;
    checkTypeName: (name: string) => void;
    findSubTypeFromParent: (instance: parentSub | object | undefined, subType: string) => TypeClass | null;
    makeErrorModificatorType: (TypeName: string, ErrorModificator?: () => void) => MnemonicaConstructor;
    reflectPrimitiveWrappers: (_thisArg: unknown) => object;
};
export default TypesUtils;
