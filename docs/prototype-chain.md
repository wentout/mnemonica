# The Prototype Chain

Every mnemonica instance is the tip of a private prototype chain. This document explains what that chain looks like, what the intermediate layers do, and why they are necessary.

---

## A normal class chain vs a mnemonica chain

In normal JavaScript classes:

```js
const alice = new Employee({ name: 'Alice' });
// alice → Employee.prototype → Object.prototype
```

Every `Employee` instance shares the same `Employee.prototype`. If one request mutates that prototype, all instances are affected.

In mnemonica:

```js
const UserType = define('UserType', function (data) {
  Object.assign(this, data);
});

const user = new UserType({ name: 'Alice' });
const admin = new user.AdminType({ role: 'admin' });
const superadmin = new admin.SuperAdminType({ level: 9000 });
```

Each instance has its own fresh prototype objects above it. The chain for `superadmin` is:

```
superadmin
  └── SuperAdminType.prototype
        └── SuperAdmin memory layer
              └── admin
                    └── AdminType.prototype
                          └── Admin memory layer
                                └── user
                                      └── UserType.prototype
                                            └── User memory layer
                                                  └── root Mnemosyne proxy
```

---

## What each layer does

### 1. The instance itself

This is the object returned by `new user.AdminType(...)`. It holds only the properties your constructor assigned:

```js
superadmin.level === 9000;
admin.role === 'admin';
user.name === 'Alice';
```

### 2. The user prototype layer

This layer holds the methods and getters the constructor's own prototype
carried when the type was defined — `define()` captures them from there
(there is no `proto` config key):

```js
function AdminConstructor(data) {
  Object.assign(this, data);
}
AdminConstructor.prototype.isAdmin = function () { return true; };

const AdminType = UserType.define('AdminType', AdminConstructor);
```

`admin.isAdmin()` resolves on this layer. This prototype is **fresh per instance**, so one `admin` cannot pollute the prototype of another.

### 3. The memory layer

This is the invisible layer that makes mnemonica work. It:

- stores the internal construction context (`__type__`, `__parent__`, `__args__`, `__timestamp__`, etc.) in a `WeakMap`, keyed by this layer;
- provides `constructor` so `admin.constructor.name === 'AdminType'`;
- links the instance to its parent instance, so `admin instanceof UserType` works.

Because the props live in a `WeakMap` attached to the memory layer, they do **not** show up in `Object.keys(instance)` or `JSON.stringify(instance)`. Those standard JavaScript operations (and object spread) read only own enumerable properties, so they see only the leaf instance's own fields. `for...in` and `utils.extract(instance)` walk the lineage and see ancestor fields. Ancestor objects are live references, not snapshots: mutating a parent later is visible through its children.

The memory layer also keeps the metadata lookup deterministic: the `WeakMap` is keyed by an internal object identity, not by any name or property that user code could replace or pollute. This is not a security boundary — JavaScript offers none within a realm — but accidental interference cannot redirect the lookup.

**Note:** `getProps(instance)` returns the *live* internal props object, not a copy — mutating it mutates the instance’s construction record. (Once `setProps` has been used on the instance, `getProps` returns a merged copy instead, and mutations on it do not persist.)

For async constructors, the memory layer also receives a `__self__` marker after the Promise resolves. This lets mnemonica defer finalization until the async work is done without running validation and hooks twice.

---

## Why three layers per type?

Normal JavaScript collapses these into one shared `prototype`. mnemonica separates them for three reasons:

1. **Isolation.** Each construction gets fresh prototype objects, so mutations cannot leak between instances or between concurrent requests.
2. **Identity-as-path.** The parent instance is physically in the prototype chain. `admin instanceof UserType` is true because `admin`’s chain walks up to the exact `user` instance it came from, not to a shared class prototype.
3. **Clean enumeration.** Internal metadata is stored in a `WeakMap` keyed by the memory layer, not as own properties on the instance.

---

## Subtype lookup

When you write `admin.SuperAdminType`, JavaScript walks the prototype chain until it reaches the **root Mnemosyne proxy**. That proxy looks up `SuperAdminType` in the type’s `__subtypes__` Map and returns a `SubTypeProxy`. When you call `new` on it, the proxy creates the new chain with `admin` as the parent.

Only the root has a Proxy. All intermediate memory layers are plain objects; the root Proxy handles lookups for the whole branch.

The Proxy is kept for an important reason: **subtypes can be defined after an instance already exists**, and the Proxy makes those new subtypes visible on existing instances by doing a live lookup in the type’s `__subtypes__` Map. If subtype constructors were attached to the memory layer at construction time, old instances would miss any subtypes added later.

---

## Your constructor’s `.prototype` is untouched

When you call `define('AdminType', AdminConstructor)`, mnemonica stores `AdminConstructor.prototype` as the type's proto (when it is an object) and copies its own property descriptors (all of them for a class, the enumerable ones for a function) onto every construction's fresh `ModificatorType.prototype` — for a root type the chain also descends from that prototype object itself. Constructions run `Reflect.construct(AdminConstructor, args, this.constructor)`: your constructor executes with `new.target` set to the per-type modificator. On the `define()` path the constructor's `.prototype` is never written, swapped, or restored. This is why you can reuse the same constructor function for several type definitions without cross-contamination.

### Root and subtype differ here

A root instance sits on its constructor's `.prototype` object: that object itself is in the chain, directly under the Mnemonica base. A subtype instance only gets a copy of its constructor's `.prototype` members. An object has one prototype link, and each subtype instance's chain must go through its own parent instance, so one shared `.prototype` object cannot be in all of those chains.

| | Constructor's `.prototype` in the chain | Member added to it later | `instance instanceof handler` |
|---|---|---|---|
| Root (`new Root()`) | Yes | Seen by existing and new instances | `true` |
| Subtype (`new root.Sub()`) | No, its members are copied | Seen by new instances only | `false` |
| Root over an explicit parent (`Root.call(x)`) | No, `x` takes that place | Seen by new instances only | `false` |

Here `handler` is the function or class you passed to `define()`. Checks against the type returned by `define()` work in all three cases. The root's `.prototype` is an ordinary object, so it also brings `Object.prototype` into the chain, which is why instances are `instanceof Object`.

---

## Classes and functions produce the same chain

Whether you define a type with a `function` or a `class`, the final chain has the same shape. For classes, mnemonica generates a wrapper class that extends your class so `super()` works; after construction it rewires the chain to the same three-layer form.

---

## Summary

- Each instance sits on a private, per-construction prototype stack.
- The visible layer is the user prototype (methods and getters).
- The invisible layer is the memory layer (internal props, parent link, constructor).
- The root has a Proxy that answers all subtype lookups for its branch.
- This design makes `instanceof`, `parent`, and path-based identity correct while keeping instance enumeration clean.
