import type { TypeDef } from '../../types';
export declare const getCanonicalType: (type: TypeDef) => TypeDef;
export declare const registerTypeConstructor: (source: object, type: TypeDef) => void;
export declare const getTypeForConstructor: (source: object) => TypeDef | undefined;
export declare const getTypeBrand: (type: TypeDef) => symbol;
export declare const installTypeBrand: (target: object, type: TypeDef) => void;
export declare const hasTypeBrand: (instance: unknown, type: TypeDef) => boolean;
