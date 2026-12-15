var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __decorateClass = (decorators, target, key, kind) => {
  var result = kind > 1 ? void 0 : kind ? __getOwnPropDesc(target, key) : target;
  for (var i5 = decorators.length - 1, decorator; i5 >= 0; i5--)
    if (decorator = decorators[i5])
      result = (kind ? decorator(target, key, result) : decorator(result)) || result;
  if (kind && result) __defProp(target, key, result);
  return result;
};

// node_modules/@lit/reactive-element/css-tag.js
var t = globalThis;
var e = t.ShadowRoot && (void 0 === t.ShadyCSS || t.ShadyCSS.nativeShadow) && "adoptedStyleSheets" in Document.prototype && "replace" in CSSStyleSheet.prototype;
var s = Symbol();
var o = /* @__PURE__ */ new WeakMap();
var n = class {
  constructor(t4, e5, o6) {
    if (this._$cssResult$ = true, o6 !== s) throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");
    this.cssText = t4, this.t = e5;
  }
  get styleSheet() {
    let t4 = this.o;
    const s4 = this.t;
    if (e && void 0 === t4) {
      const e5 = void 0 !== s4 && 1 === s4.length;
      e5 && (t4 = o.get(s4)), void 0 === t4 && ((this.o = t4 = new CSSStyleSheet()).replaceSync(this.cssText), e5 && o.set(s4, t4));
    }
    return t4;
  }
  toString() {
    return this.cssText;
  }
};
var r = (t4) => new n("string" == typeof t4 ? t4 : t4 + "", void 0, s);
var i = (t4, ...e5) => {
  const o6 = 1 === t4.length ? t4[0] : e5.reduce((e6, s4, o7) => e6 + ((t5) => {
    if (true === t5._$cssResult$) return t5.cssText;
    if ("number" == typeof t5) return t5;
    throw Error("Value passed to 'css' function must be a 'css' function result: " + t5 + ". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.");
  })(s4) + t4[o7 + 1], t4[0]);
  return new n(o6, t4, s);
};
var S = (s4, o6) => {
  if (e) s4.adoptedStyleSheets = o6.map((t4) => t4 instanceof CSSStyleSheet ? t4 : t4.styleSheet);
  else for (const e5 of o6) {
    const o7 = document.createElement("style"), n5 = t.litNonce;
    void 0 !== n5 && o7.setAttribute("nonce", n5), o7.textContent = e5.cssText, s4.appendChild(o7);
  }
};
var c = e ? (t4) => t4 : (t4) => t4 instanceof CSSStyleSheet ? ((t5) => {
  let e5 = "";
  for (const s4 of t5.cssRules) e5 += s4.cssText;
  return r(e5);
})(t4) : t4;

// node_modules/@lit/reactive-element/reactive-element.js
var { is: i2, defineProperty: e2, getOwnPropertyDescriptor: h, getOwnPropertyNames: r2, getOwnPropertySymbols: o2, getPrototypeOf: n2 } = Object;
var a = globalThis;
var c2 = a.trustedTypes;
var l = c2 ? c2.emptyScript : "";
var p = a.reactiveElementPolyfillSupport;
var d = (t4, s4) => t4;
var u = { toAttribute(t4, s4) {
  switch (s4) {
    case Boolean:
      t4 = t4 ? l : null;
      break;
    case Object:
    case Array:
      t4 = null == t4 ? t4 : JSON.stringify(t4);
  }
  return t4;
}, fromAttribute(t4, s4) {
  let i5 = t4;
  switch (s4) {
    case Boolean:
      i5 = null !== t4;
      break;
    case Number:
      i5 = null === t4 ? null : Number(t4);
      break;
    case Object:
    case Array:
      try {
        i5 = JSON.parse(t4);
      } catch (t5) {
        i5 = null;
      }
  }
  return i5;
} };
var f = (t4, s4) => !i2(t4, s4);
var b = { attribute: true, type: String, converter: u, reflect: false, useDefault: false, hasChanged: f };
Symbol.metadata ??= Symbol("metadata"), a.litPropertyMetadata ??= /* @__PURE__ */ new WeakMap();
var y = class extends HTMLElement {
  static addInitializer(t4) {
    this._$Ei(), (this.l ??= []).push(t4);
  }
  static get observedAttributes() {
    return this.finalize(), this._$Eh && [...this._$Eh.keys()];
  }
  static createProperty(t4, s4 = b) {
    if (s4.state && (s4.attribute = false), this._$Ei(), this.prototype.hasOwnProperty(t4) && ((s4 = Object.create(s4)).wrapped = true), this.elementProperties.set(t4, s4), !s4.noAccessor) {
      const i5 = Symbol(), h3 = this.getPropertyDescriptor(t4, i5, s4);
      void 0 !== h3 && e2(this.prototype, t4, h3);
    }
  }
  static getPropertyDescriptor(t4, s4, i5) {
    const { get: e5, set: r6 } = h(this.prototype, t4) ?? { get() {
      return this[s4];
    }, set(t5) {
      this[s4] = t5;
    } };
    return { get: e5, set(s5) {
      const h3 = e5?.call(this);
      r6?.call(this, s5), this.requestUpdate(t4, h3, i5);
    }, configurable: true, enumerable: true };
  }
  static getPropertyOptions(t4) {
    return this.elementProperties.get(t4) ?? b;
  }
  static _$Ei() {
    if (this.hasOwnProperty(d("elementProperties"))) return;
    const t4 = n2(this);
    t4.finalize(), void 0 !== t4.l && (this.l = [...t4.l]), this.elementProperties = new Map(t4.elementProperties);
  }
  static finalize() {
    if (this.hasOwnProperty(d("finalized"))) return;
    if (this.finalized = true, this._$Ei(), this.hasOwnProperty(d("properties"))) {
      const t5 = this.properties, s4 = [...r2(t5), ...o2(t5)];
      for (const i5 of s4) this.createProperty(i5, t5[i5]);
    }
    const t4 = this[Symbol.metadata];
    if (null !== t4) {
      const s4 = litPropertyMetadata.get(t4);
      if (void 0 !== s4) for (const [t5, i5] of s4) this.elementProperties.set(t5, i5);
    }
    this._$Eh = /* @__PURE__ */ new Map();
    for (const [t5, s4] of this.elementProperties) {
      const i5 = this._$Eu(t5, s4);
      void 0 !== i5 && this._$Eh.set(i5, t5);
    }
    this.elementStyles = this.finalizeStyles(this.styles);
  }
  static finalizeStyles(s4) {
    const i5 = [];
    if (Array.isArray(s4)) {
      const e5 = new Set(s4.flat(1 / 0).reverse());
      for (const s5 of e5) i5.unshift(c(s5));
    } else void 0 !== s4 && i5.push(c(s4));
    return i5;
  }
  static _$Eu(t4, s4) {
    const i5 = s4.attribute;
    return false === i5 ? void 0 : "string" == typeof i5 ? i5 : "string" == typeof t4 ? t4.toLowerCase() : void 0;
  }
  constructor() {
    super(), this._$Ep = void 0, this.isUpdatePending = false, this.hasUpdated = false, this._$Em = null, this._$Ev();
  }
  _$Ev() {
    this._$ES = new Promise((t4) => this.enableUpdating = t4), this._$AL = /* @__PURE__ */ new Map(), this._$E_(), this.requestUpdate(), this.constructor.l?.forEach((t4) => t4(this));
  }
  addController(t4) {
    (this._$EO ??= /* @__PURE__ */ new Set()).add(t4), void 0 !== this.renderRoot && this.isConnected && t4.hostConnected?.();
  }
  removeController(t4) {
    this._$EO?.delete(t4);
  }
  _$E_() {
    const t4 = /* @__PURE__ */ new Map(), s4 = this.constructor.elementProperties;
    for (const i5 of s4.keys()) this.hasOwnProperty(i5) && (t4.set(i5, this[i5]), delete this[i5]);
    t4.size > 0 && (this._$Ep = t4);
  }
  createRenderRoot() {
    const t4 = this.shadowRoot ?? this.attachShadow(this.constructor.shadowRootOptions);
    return S(t4, this.constructor.elementStyles), t4;
  }
  connectedCallback() {
    this.renderRoot ??= this.createRenderRoot(), this.enableUpdating(true), this._$EO?.forEach((t4) => t4.hostConnected?.());
  }
  enableUpdating(t4) {
  }
  disconnectedCallback() {
    this._$EO?.forEach((t4) => t4.hostDisconnected?.());
  }
  attributeChangedCallback(t4, s4, i5) {
    this._$AK(t4, i5);
  }
  _$ET(t4, s4) {
    const i5 = this.constructor.elementProperties.get(t4), e5 = this.constructor._$Eu(t4, i5);
    if (void 0 !== e5 && true === i5.reflect) {
      const h3 = (void 0 !== i5.converter?.toAttribute ? i5.converter : u).toAttribute(s4, i5.type);
      this._$Em = t4, null == h3 ? this.removeAttribute(e5) : this.setAttribute(e5, h3), this._$Em = null;
    }
  }
  _$AK(t4, s4) {
    const i5 = this.constructor, e5 = i5._$Eh.get(t4);
    if (void 0 !== e5 && this._$Em !== e5) {
      const t5 = i5.getPropertyOptions(e5), h3 = "function" == typeof t5.converter ? { fromAttribute: t5.converter } : void 0 !== t5.converter?.fromAttribute ? t5.converter : u;
      this._$Em = e5;
      const r6 = h3.fromAttribute(s4, t5.type);
      this[e5] = r6 ?? this._$Ej?.get(e5) ?? r6, this._$Em = null;
    }
  }
  requestUpdate(t4, s4, i5, e5 = false, h3) {
    if (void 0 !== t4) {
      const r6 = this.constructor;
      if (false === e5 && (h3 = this[t4]), i5 ??= r6.getPropertyOptions(t4), !((i5.hasChanged ?? f)(h3, s4) || i5.useDefault && i5.reflect && h3 === this._$Ej?.get(t4) && !this.hasAttribute(r6._$Eu(t4, i5)))) return;
      this.C(t4, s4, i5);
    }
    false === this.isUpdatePending && (this._$ES = this._$EP());
  }
  C(t4, s4, { useDefault: i5, reflect: e5, wrapped: h3 }, r6) {
    i5 && !(this._$Ej ??= /* @__PURE__ */ new Map()).has(t4) && (this._$Ej.set(t4, r6 ?? s4 ?? this[t4]), true !== h3 || void 0 !== r6) || (this._$AL.has(t4) || (this.hasUpdated || i5 || (s4 = void 0), this._$AL.set(t4, s4)), true === e5 && this._$Em !== t4 && (this._$Eq ??= /* @__PURE__ */ new Set()).add(t4));
  }
  async _$EP() {
    this.isUpdatePending = true;
    try {
      await this._$ES;
    } catch (t5) {
      Promise.reject(t5);
    }
    const t4 = this.scheduleUpdate();
    return null != t4 && await t4, !this.isUpdatePending;
  }
  scheduleUpdate() {
    return this.performUpdate();
  }
  performUpdate() {
    if (!this.isUpdatePending) return;
    if (!this.hasUpdated) {
      if (this.renderRoot ??= this.createRenderRoot(), this._$Ep) {
        for (const [t6, s5] of this._$Ep) this[t6] = s5;
        this._$Ep = void 0;
      }
      const t5 = this.constructor.elementProperties;
      if (t5.size > 0) for (const [s5, i5] of t5) {
        const { wrapped: t6 } = i5, e5 = this[s5];
        true !== t6 || this._$AL.has(s5) || void 0 === e5 || this.C(s5, void 0, i5, e5);
      }
    }
    let t4 = false;
    const s4 = this._$AL;
    try {
      t4 = this.shouldUpdate(s4), t4 ? (this.willUpdate(s4), this._$EO?.forEach((t5) => t5.hostUpdate?.()), this.update(s4)) : this._$EM();
    } catch (s5) {
      throw t4 = false, this._$EM(), s5;
    }
    t4 && this._$AE(s4);
  }
  willUpdate(t4) {
  }
  _$AE(t4) {
    this._$EO?.forEach((t5) => t5.hostUpdated?.()), this.hasUpdated || (this.hasUpdated = true, this.firstUpdated(t4)), this.updated(t4);
  }
  _$EM() {
    this._$AL = /* @__PURE__ */ new Map(), this.isUpdatePending = false;
  }
  get updateComplete() {
    return this.getUpdateComplete();
  }
  getUpdateComplete() {
    return this._$ES;
  }
  shouldUpdate(t4) {
    return true;
  }
  update(t4) {
    this._$Eq &&= this._$Eq.forEach((t5) => this._$ET(t5, this[t5])), this._$EM();
  }
  updated(t4) {
  }
  firstUpdated(t4) {
  }
};
y.elementStyles = [], y.shadowRootOptions = { mode: "open" }, y[d("elementProperties")] = /* @__PURE__ */ new Map(), y[d("finalized")] = /* @__PURE__ */ new Map(), p?.({ ReactiveElement: y }), (a.reactiveElementVersions ??= []).push("2.1.2");

// node_modules/lit-html/lit-html.js
var t2 = globalThis;
var i3 = (t4) => t4;
var s2 = t2.trustedTypes;
var e3 = s2 ? s2.createPolicy("lit-html", { createHTML: (t4) => t4 }) : void 0;
var h2 = "$lit$";
var o3 = `lit$${Math.random().toFixed(9).slice(2)}$`;
var n3 = "?" + o3;
var r3 = `<${n3}>`;
var l2 = document;
var c3 = () => l2.createComment("");
var a2 = (t4) => null === t4 || "object" != typeof t4 && "function" != typeof t4;
var u2 = Array.isArray;
var d2 = (t4) => u2(t4) || "function" == typeof t4?.[Symbol.iterator];
var f2 = "[ 	\n\f\r]";
var v = /<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g;
var _ = /-->/g;
var m = />/g;
var p2 = RegExp(`>|${f2}(?:([^\\s"'>=/]+)(${f2}*=${f2}*(?:[^ 	
\f\r"'\`<>=]|("|')|))|$)`, "g");
var g = /'/g;
var $ = /"/g;
var y2 = /^(?:script|style|textarea|title)$/i;
var x = (t4) => (i5, ...s4) => ({ _$litType$: t4, strings: i5, values: s4 });
var b2 = x(1);
var w = x(2);
var T = x(3);
var E = Symbol.for("lit-noChange");
var A = Symbol.for("lit-nothing");
var C = /* @__PURE__ */ new WeakMap();
var P = l2.createTreeWalker(l2, 129);
function V(t4, i5) {
  if (!u2(t4) || !t4.hasOwnProperty("raw")) throw Error("invalid template strings array");
  return void 0 !== e3 ? e3.createHTML(i5) : i5;
}
var N = (t4, i5) => {
  const s4 = t4.length - 1, e5 = [];
  let n5, l3 = 2 === i5 ? "<svg>" : 3 === i5 ? "<math>" : "", c4 = v;
  for (let i6 = 0; i6 < s4; i6++) {
    const s5 = t4[i6];
    let a3, u3, d3 = -1, f3 = 0;
    for (; f3 < s5.length && (c4.lastIndex = f3, u3 = c4.exec(s5), null !== u3); ) f3 = c4.lastIndex, c4 === v ? "!--" === u3[1] ? c4 = _ : void 0 !== u3[1] ? c4 = m : void 0 !== u3[2] ? (y2.test(u3[2]) && (n5 = RegExp("</" + u3[2], "g")), c4 = p2) : void 0 !== u3[3] && (c4 = p2) : c4 === p2 ? ">" === u3[0] ? (c4 = n5 ?? v, d3 = -1) : void 0 === u3[1] ? d3 = -2 : (d3 = c4.lastIndex - u3[2].length, a3 = u3[1], c4 = void 0 === u3[3] ? p2 : '"' === u3[3] ? $ : g) : c4 === $ || c4 === g ? c4 = p2 : c4 === _ || c4 === m ? c4 = v : (c4 = p2, n5 = void 0);
    const x2 = c4 === p2 && t4[i6 + 1].startsWith("/>") ? " " : "";
    l3 += c4 === v ? s5 + r3 : d3 >= 0 ? (e5.push(a3), s5.slice(0, d3) + h2 + s5.slice(d3) + o3 + x2) : s5 + o3 + (-2 === d3 ? i6 : x2);
  }
  return [V(t4, l3 + (t4[s4] || "<?>") + (2 === i5 ? "</svg>" : 3 === i5 ? "</math>" : "")), e5];
};
var S2 = class _S {
  constructor({ strings: t4, _$litType$: i5 }, e5) {
    let r6;
    this.parts = [];
    let l3 = 0, a3 = 0;
    const u3 = t4.length - 1, d3 = this.parts, [f3, v2] = N(t4, i5);
    if (this.el = _S.createElement(f3, e5), P.currentNode = this.el.content, 2 === i5 || 3 === i5) {
      const t5 = this.el.content.firstChild;
      t5.replaceWith(...t5.childNodes);
    }
    for (; null !== (r6 = P.nextNode()) && d3.length < u3; ) {
      if (1 === r6.nodeType) {
        if (r6.hasAttributes()) for (const t5 of r6.getAttributeNames()) if (t5.endsWith(h2)) {
          const i6 = v2[a3++], s4 = r6.getAttribute(t5).split(o3), e6 = /([.?@])?(.*)/.exec(i6);
          d3.push({ type: 1, index: l3, name: e6[2], strings: s4, ctor: "." === e6[1] ? I : "?" === e6[1] ? L : "@" === e6[1] ? z : H }), r6.removeAttribute(t5);
        } else t5.startsWith(o3) && (d3.push({ type: 6, index: l3 }), r6.removeAttribute(t5));
        if (y2.test(r6.tagName)) {
          const t5 = r6.textContent.split(o3), i6 = t5.length - 1;
          if (i6 > 0) {
            r6.textContent = s2 ? s2.emptyScript : "";
            for (let s4 = 0; s4 < i6; s4++) r6.append(t5[s4], c3()), P.nextNode(), d3.push({ type: 2, index: ++l3 });
            r6.append(t5[i6], c3());
          }
        }
      } else if (8 === r6.nodeType) if (r6.data === n3) d3.push({ type: 2, index: l3 });
      else {
        let t5 = -1;
        for (; -1 !== (t5 = r6.data.indexOf(o3, t5 + 1)); ) d3.push({ type: 7, index: l3 }), t5 += o3.length - 1;
      }
      l3++;
    }
  }
  static createElement(t4, i5) {
    const s4 = l2.createElement("template");
    return s4.innerHTML = t4, s4;
  }
};
function M(t4, i5, s4 = t4, e5) {
  if (i5 === E) return i5;
  let h3 = void 0 !== e5 ? s4._$Co?.[e5] : s4._$Cl;
  const o6 = a2(i5) ? void 0 : i5._$litDirective$;
  return h3?.constructor !== o6 && (h3?._$AO?.(false), void 0 === o6 ? h3 = void 0 : (h3 = new o6(t4), h3._$AT(t4, s4, e5)), void 0 !== e5 ? (s4._$Co ??= [])[e5] = h3 : s4._$Cl = h3), void 0 !== h3 && (i5 = M(t4, h3._$AS(t4, i5.values), h3, e5)), i5;
}
var R = class {
  constructor(t4, i5) {
    this._$AV = [], this._$AN = void 0, this._$AD = t4, this._$AM = i5;
  }
  get parentNode() {
    return this._$AM.parentNode;
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  u(t4) {
    const { el: { content: i5 }, parts: s4 } = this._$AD, e5 = (t4?.creationScope ?? l2).importNode(i5, true);
    P.currentNode = e5;
    let h3 = P.nextNode(), o6 = 0, n5 = 0, r6 = s4[0];
    for (; void 0 !== r6; ) {
      if (o6 === r6.index) {
        let i6;
        2 === r6.type ? i6 = new k(h3, h3.nextSibling, this, t4) : 1 === r6.type ? i6 = new r6.ctor(h3, r6.name, r6.strings, this, t4) : 6 === r6.type && (i6 = new Z(h3, this, t4)), this._$AV.push(i6), r6 = s4[++n5];
      }
      o6 !== r6?.index && (h3 = P.nextNode(), o6++);
    }
    return P.currentNode = l2, e5;
  }
  p(t4) {
    let i5 = 0;
    for (const s4 of this._$AV) void 0 !== s4 && (void 0 !== s4.strings ? (s4._$AI(t4, s4, i5), i5 += s4.strings.length - 2) : s4._$AI(t4[i5])), i5++;
  }
};
var k = class _k {
  get _$AU() {
    return this._$AM?._$AU ?? this._$Cv;
  }
  constructor(t4, i5, s4, e5) {
    this.type = 2, this._$AH = A, this._$AN = void 0, this._$AA = t4, this._$AB = i5, this._$AM = s4, this.options = e5, this._$Cv = e5?.isConnected ?? true;
  }
  get parentNode() {
    let t4 = this._$AA.parentNode;
    const i5 = this._$AM;
    return void 0 !== i5 && 11 === t4?.nodeType && (t4 = i5.parentNode), t4;
  }
  get startNode() {
    return this._$AA;
  }
  get endNode() {
    return this._$AB;
  }
  _$AI(t4, i5 = this) {
    t4 = M(this, t4, i5), a2(t4) ? t4 === A || null == t4 || "" === t4 ? (this._$AH !== A && this._$AR(), this._$AH = A) : t4 !== this._$AH && t4 !== E && this._(t4) : void 0 !== t4._$litType$ ? this.$(t4) : void 0 !== t4.nodeType ? this.T(t4) : d2(t4) ? this.k(t4) : this._(t4);
  }
  O(t4) {
    return this._$AA.parentNode.insertBefore(t4, this._$AB);
  }
  T(t4) {
    this._$AH !== t4 && (this._$AR(), this._$AH = this.O(t4));
  }
  _(t4) {
    this._$AH !== A && a2(this._$AH) ? this._$AA.nextSibling.data = t4 : this.T(l2.createTextNode(t4)), this._$AH = t4;
  }
  $(t4) {
    const { values: i5, _$litType$: s4 } = t4, e5 = "number" == typeof s4 ? this._$AC(t4) : (void 0 === s4.el && (s4.el = S2.createElement(V(s4.h, s4.h[0]), this.options)), s4);
    if (this._$AH?._$AD === e5) this._$AH.p(i5);
    else {
      const t5 = new R(e5, this), s5 = t5.u(this.options);
      t5.p(i5), this.T(s5), this._$AH = t5;
    }
  }
  _$AC(t4) {
    let i5 = C.get(t4.strings);
    return void 0 === i5 && C.set(t4.strings, i5 = new S2(t4)), i5;
  }
  k(t4) {
    u2(this._$AH) || (this._$AH = [], this._$AR());
    const i5 = this._$AH;
    let s4, e5 = 0;
    for (const h3 of t4) e5 === i5.length ? i5.push(s4 = new _k(this.O(c3()), this.O(c3()), this, this.options)) : s4 = i5[e5], s4._$AI(h3), e5++;
    e5 < i5.length && (this._$AR(s4 && s4._$AB.nextSibling, e5), i5.length = e5);
  }
  _$AR(t4 = this._$AA.nextSibling, s4) {
    for (this._$AP?.(false, true, s4); t4 !== this._$AB; ) {
      const s5 = i3(t4).nextSibling;
      i3(t4).remove(), t4 = s5;
    }
  }
  setConnected(t4) {
    void 0 === this._$AM && (this._$Cv = t4, this._$AP?.(t4));
  }
};
var H = class {
  get tagName() {
    return this.element.tagName;
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  constructor(t4, i5, s4, e5, h3) {
    this.type = 1, this._$AH = A, this._$AN = void 0, this.element = t4, this.name = i5, this._$AM = e5, this.options = h3, s4.length > 2 || "" !== s4[0] || "" !== s4[1] ? (this._$AH = Array(s4.length - 1).fill(new String()), this.strings = s4) : this._$AH = A;
  }
  _$AI(t4, i5 = this, s4, e5) {
    const h3 = this.strings;
    let o6 = false;
    if (void 0 === h3) t4 = M(this, t4, i5, 0), o6 = !a2(t4) || t4 !== this._$AH && t4 !== E, o6 && (this._$AH = t4);
    else {
      const e6 = t4;
      let n5, r6;
      for (t4 = h3[0], n5 = 0; n5 < h3.length - 1; n5++) r6 = M(this, e6[s4 + n5], i5, n5), r6 === E && (r6 = this._$AH[n5]), o6 ||= !a2(r6) || r6 !== this._$AH[n5], r6 === A ? t4 = A : t4 !== A && (t4 += (r6 ?? "") + h3[n5 + 1]), this._$AH[n5] = r6;
    }
    o6 && !e5 && this.j(t4);
  }
  j(t4) {
    t4 === A ? this.element.removeAttribute(this.name) : this.element.setAttribute(this.name, t4 ?? "");
  }
};
var I = class extends H {
  constructor() {
    super(...arguments), this.type = 3;
  }
  j(t4) {
    this.element[this.name] = t4 === A ? void 0 : t4;
  }
};
var L = class extends H {
  constructor() {
    super(...arguments), this.type = 4;
  }
  j(t4) {
    this.element.toggleAttribute(this.name, !!t4 && t4 !== A);
  }
};
var z = class extends H {
  constructor(t4, i5, s4, e5, h3) {
    super(t4, i5, s4, e5, h3), this.type = 5;
  }
  _$AI(t4, i5 = this) {
    if ((t4 = M(this, t4, i5, 0) ?? A) === E) return;
    const s4 = this._$AH, e5 = t4 === A && s4 !== A || t4.capture !== s4.capture || t4.once !== s4.once || t4.passive !== s4.passive, h3 = t4 !== A && (s4 === A || e5);
    e5 && this.element.removeEventListener(this.name, this, s4), h3 && this.element.addEventListener(this.name, this, t4), this._$AH = t4;
  }
  handleEvent(t4) {
    "function" == typeof this._$AH ? this._$AH.call(this.options?.host ?? this.element, t4) : this._$AH.handleEvent(t4);
  }
};
var Z = class {
  constructor(t4, i5, s4) {
    this.element = t4, this.type = 6, this._$AN = void 0, this._$AM = i5, this.options = s4;
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  _$AI(t4) {
    M(this, t4);
  }
};
var B = t2.litHtmlPolyfillSupport;
B?.(S2, k), (t2.litHtmlVersions ??= []).push("3.3.3");
var D = (t4, i5, s4) => {
  const e5 = s4?.renderBefore ?? i5;
  let h3 = e5._$litPart$;
  if (void 0 === h3) {
    const t5 = s4?.renderBefore ?? null;
    e5._$litPart$ = h3 = new k(i5.insertBefore(c3(), t5), t5, void 0, s4 ?? {});
  }
  return h3._$AI(t4), h3;
};

// node_modules/lit-element/lit-element.js
var s3 = globalThis;
var i4 = class extends y {
  constructor() {
    super(...arguments), this.renderOptions = { host: this }, this._$Do = void 0;
  }
  createRenderRoot() {
    const t4 = super.createRenderRoot();
    return this.renderOptions.renderBefore ??= t4.firstChild, t4;
  }
  update(t4) {
    const r6 = this.render();
    this.hasUpdated || (this.renderOptions.isConnected = this.isConnected), super.update(t4), this._$Do = D(r6, this.renderRoot, this.renderOptions);
  }
  connectedCallback() {
    super.connectedCallback(), this._$Do?.setConnected(true);
  }
  disconnectedCallback() {
    super.disconnectedCallback(), this._$Do?.setConnected(false);
  }
  render() {
    return E;
  }
};
i4._$litElement$ = true, i4["finalized"] = true, s3.litElementHydrateSupport?.({ LitElement: i4 });
var o4 = s3.litElementPolyfillSupport;
o4?.({ LitElement: i4 });
(s3.litElementVersions ??= []).push("4.2.2");

// node_modules/@lit/reactive-element/decorators/custom-element.js
var t3 = (t4) => (e5, o6) => {
  void 0 !== o6 ? o6.addInitializer(() => {
    customElements.define(t4, e5);
  }) : customElements.define(t4, e5);
};

// node_modules/@lit/reactive-element/decorators/property.js
var o5 = { attribute: true, type: String, converter: u, reflect: false, hasChanged: f };
var r4 = (t4 = o5, e5, r6) => {
  const { kind: n5, metadata: i5 } = r6;
  let s4 = globalThis.litPropertyMetadata.get(i5);
  if (void 0 === s4 && globalThis.litPropertyMetadata.set(i5, s4 = /* @__PURE__ */ new Map()), "setter" === n5 && ((t4 = Object.create(t4)).wrapped = true), s4.set(r6.name, t4), "accessor" === n5) {
    const { name: o6 } = r6;
    return { set(r7) {
      const n6 = e5.get.call(this);
      e5.set.call(this, r7), this.requestUpdate(o6, n6, t4, true, r7);
    }, init(e6) {
      return void 0 !== e6 && this.C(o6, void 0, t4, e6), e6;
    } };
  }
  if ("setter" === n5) {
    const { name: o6 } = r6;
    return function(r7) {
      const n6 = this[o6];
      e5.call(this, r7), this.requestUpdate(o6, n6, t4, true, r7);
    };
  }
  throw Error("Unsupported decorator location: " + n5);
};
function n4(t4) {
  return (e5, o6) => "object" == typeof o6 ? r4(t4, e5, o6) : ((t5, e6, o7) => {
    const r6 = e6.hasOwnProperty(o7);
    return e6.constructor.createProperty(o7, t5), r6 ? Object.getOwnPropertyDescriptor(e6, o7) : void 0;
  })(t4, e5, o6);
}

// node_modules/@lit/reactive-element/decorators/state.js
function r5(r6) {
  return n4({ ...r6, state: true, attribute: false });
}

// src/i18n.ts
var translations = {
  de: {
    // Zustände
    online: "Online",
    no_entities: "Keine Hermes-Entities gefunden",
    offline: "Offline",
    offline_since: "Offline \u2014 seit {time} nicht erreichbar",
    degraded: "Eingeschr\xE4nkt",
    degraded_reason: "Eingeschr\xE4nkt \u2014 {reason}",
    unknown: "Unbekannt",
    attention: "Plattform-Warnung",
    stale: "Daten veraltet (seit {time})",
    // Aktivität
    running: "L\xE4uft:",
    running_generic: "Aktivit\xE4t l\xE4uft",
    runs_active: "{n} aktive L\xE4ufe",
    delegations_active: "{n} aktive Delegationen",
    idle: "Kein aktiver Lauf",
    // Modell / Jobs
    model: "Modell",
    next_job: "N\xE4chster Job:",
    no_next_job: "Kein Job geplant",
    // Verlauf
    last: "Zuletzt:",
    tokens: "Tokens",
    untitled: "(ohne Titel)",
    no_runs: "Keine L\xE4ufe aufgezeichnet",
    history_open: "Verlauf anzeigen",
    history_close: "Verlauf ausblenden",
    // Kacheln (erweitert)
    tile_runs: "Runs",
    tile_delegations: "Delegationen",
    tile_jobs: "Jobs",
    tile_platforms: "Plattformen",
    today: "heute",
    paused_count: "{n} pausiert",
    failing_count: "{n} fehlerhaft",
    connected_count: "{n} verbunden",
    none: "\u2014",
    // Quellen
    source_cron: "Cron",
    source_telegram: "Telegram",
    source_subagent: "Delegation",
    source_api_server: "API",
    source_tui: "CLI",
    source_local: "Lokal",
    source_desktop: "Desktop",
    // Aktionen
    run_now: "Run starten",
    run_stop: "Run stoppen",
    run_stop_confirm: "Run wirklich stoppen? (nur API-Runs)",
    confirm: "Best\xE4tigen",
    cancel: "Abbrechen",
    // Relative Zeiten
    just_now: "gerade",
    minutes_ago: "vor {n} Min.",
    hours_ago: "vor {n} Std.",
    days_ago: "vor {n} Tg.",
    in_minutes: "in {n} Min.",
    in_hours: "in {n} Std.",
    in_days: "in {n} Tg.",
    // Editor-Labels
    label_entity_online: "Online-Binary-Sensor",
    label_entity_health: "Health-Sensor",
    label_entity_health_reason: "Health-Grund-Sensor",
    label_entity_active: "Aktivit\xE4ts-Sensor",
    label_entity_runs: "Runs-Sensor",
    label_entity_tokens: "Token-Sensor (letzter Lauf)",
    label_entity_last_activity: "Letzte Aktivit\xE4t",
    label_entity_version: "Versions-Sensor",
    label_entity_model: "Modell-Sensor",
    label_entity_jobs_active: "Aktive Jobs",
    label_entity_jobs_paused: "Pausierte Jobs",
    label_entity_jobs_failing: "Fehlerhafte Jobs",
    label_entity_next_job: "N\xE4chster Job (Name)",
    label_entity_next_job_time: "N\xE4chster Job (Zeit)",
    label_entity_run_now: "rest_command: Run starten",
    label_entity_run_stop: "rest_command: Run stoppen",
    label_mode: "Darstellung",
    mode_auto: "Auto",
    mode_compact: "Kompakt",
    mode_expanded: "Erweitert",
    label_history: "Verlauf anzeigen",
    label_max_runs: "Runs im Verlauf (10\u201320)",
    label_sparkline: "Mini-Sparkline",
    label_buttons: "Aktionstasten",
    label_stale: "Veraltet-nach (Minuten)",
    label_extra_entities: "Extra-Entities",
    helper_entities: "Leer lassen f\xFCr automatische Erkennung."
  },
  en: {
    online: "Online",
    no_entities: "No Hermes entities found",
    offline: "Offline",
    offline_since: "Offline \u2014 unreachable since {time}",
    degraded: "Degraded",
    degraded_reason: "Degraded \u2014 {reason}",
    unknown: "Unknown",
    attention: "Platform warning",
    stale: "Data stale (since {time})",
    running: "Running:",
    running_generic: "Activity in progress",
    runs_active: "{n} active runs",
    delegations_active: "{n} active delegations",
    idle: "No active run",
    model: "Model",
    next_job: "Next job:",
    no_next_job: "No jobs scheduled",
    last: "Last:",
    tokens: "tokens",
    untitled: "(untitled)",
    no_runs: "No runs recorded",
    history_open: "Show history",
    history_close: "Hide history",
    tile_runs: "Runs",
    tile_delegations: "Delegations",
    tile_jobs: "Jobs",
    tile_platforms: "Platforms",
    today: "today",
    paused_count: "{n} paused",
    failing_count: "{n} failing",
    connected_count: "{n} connected",
    none: "\u2014",
    source_cron: "Cron",
    source_telegram: "Telegram",
    source_subagent: "Delegation",
    source_api_server: "API",
    source_tui: "CLI",
    source_local: "Local",
    source_desktop: "Desktop",
    run_now: "Start run",
    run_stop: "Stop run",
    run_stop_confirm: "Really stop the run? (API runs only)",
    confirm: "Confirm",
    cancel: "Cancel",
    just_now: "just now",
    minutes_ago: "{n} min ago",
    hours_ago: "{n} h ago",
    days_ago: "{n} d ago",
    in_minutes: "in {n} min",
    in_hours: "in {n} h",
    in_days: "in {n} d",
    label_entity_online: "Online binary sensor",
    label_entity_health: "Health sensor",
    label_entity_health_reason: "Health reason sensor",
    label_entity_active: "Activity sensor",
    label_entity_runs: "Runs sensor",
    label_entity_tokens: "Token sensor (last run)",
    label_entity_last_activity: "Last activity",
    label_entity_version: "Version sensor",
    label_entity_model: "Model sensor",
    label_entity_jobs_active: "Active jobs",
    label_entity_jobs_paused: "Paused jobs",
    label_entity_jobs_failing: "Failing jobs",
    label_entity_next_job: "Next job (name)",
    label_entity_next_job_time: "Next job (time)",
    label_entity_run_now: "rest_command: start run",
    label_entity_run_stop: "rest_command: stop run",
    label_mode: "Layout",
    mode_auto: "Auto",
    mode_compact: "Compact",
    mode_expanded: "Expanded",
    label_history: "Show history",
    label_max_runs: "Runs in history (10\u201320)",
    label_sparkline: "Mini sparkline",
    label_buttons: "Action buttons",
    label_stale: "Stale after (minutes)",
    label_extra_entities: "Extra entities",
    helper_entities: "Leave empty for automatic detection."
  }
};
function pickLang(language) {
  return typeof language === "string" && language.toLowerCase().startsWith("de") ? "de" : "en";
}
function translate(lang, key, values) {
  const table = translations[lang];
  let text = table[key] ?? translations.en[key] ?? key;
  if (values) {
    for (const [k2, v2] of Object.entries(values)) {
      text = text.replaceAll(`{${k2}}`, String(v2));
    }
  }
  return text;
}

// src/status.ts
function parseTime(value) {
  if (value == null) return null;
  if (typeof value === "number") {
    if (!Number.isFinite(value)) return null;
    return value < 1e12 ? value * 1e3 : value;
  }
  if (value instanceof Date) return value.getTime();
  if (typeof value === "string") {
    const t4 = Date.parse(value);
    return Number.isNaN(t4) ? null : t4;
  }
  return null;
}
function formatClock(ms, lang) {
  return new Intl.DateTimeFormat(lang === "de" ? "de-DE" : "en-US", {
    hour: "2-digit",
    minute: "2-digit"
  }).format(new Date(ms));
}
function relativeTime(value, nowMs, lang) {
  const ms = parseTime(value);
  if (ms == null) return null;
  const diff = nowMs - ms;
  const abs = Math.abs(diff);
  if (abs < 6e4) return translate(lang, "just_now");
  const min = Math.max(1, Math.round(abs / 6e4));
  if (abs < 36e5) {
    return translate(lang, diff >= 0 ? "minutes_ago" : "in_minutes", { n: min });
  }
  const h3 = Math.max(1, Math.round(abs / 36e5));
  if (abs < 864e5) {
    return translate(lang, diff >= 0 ? "hours_ago" : "in_hours", { n: h3 });
  }
  const d3 = Math.max(1, Math.round(abs / 864e5));
  return translate(lang, diff >= 0 ? "days_ago" : "in_days", { n: d3 });
}
function formatTokensCompact(n5, lang) {
  const locale = lang === "de" ? "de-DE" : "en-US";
  if (!Number.isFinite(n5)) return "0";
  const fmt = (v2) => new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(v2);
  const abs = Math.abs(n5);
  if (abs < 1e3) return fmt(n5);
  if (abs < 1e6) return `${fmt(n5 / 1e3)}k`;
  return `${fmt(n5 / 1e6)}M`;
}
function formatNumber(n5, lang) {
  if (!Number.isFinite(n5)) return "0";
  return new Intl.NumberFormat(lang === "de" ? "de-DE" : "en-US").format(n5);
}
function numOr0(v2) {
  return typeof v2 === "number" && Number.isFinite(v2) ? v2 : 0;
}
function strOrNull(v2) {
  return typeof v2 === "string" && v2.length > 0 ? v2 : null;
}
function toRunItem(row) {
  if (!row || typeof row !== "object") return null;
  const r6 = row;
  const started = parseTime(r6.started_at);
  const ended = parseTime(r6.ended_at);
  const input = numOr0(r6.input_tokens);
  const output = numOr0(r6.output_tokens);
  return {
    id: strOrNull(r6.id),
    title: strOrNull(r6.title),
    source: strOrNull(r6.source),
    model: strOrNull(r6.model),
    started_at: started,
    ended_at: ended,
    duration_s: started != null && ended != null ? Math.max(0, (ended - started) / 1e3) : null,
    input_tokens: input,
    output_tokens: output,
    cache_read_tokens: numOr0(r6.cache_read_tokens),
    reasoning_tokens: numOr0(r6.reasoning_tokens),
    total_tokens: input + output,
    running: ended == null
  };
}
function buildRunList(raw, maxRuns) {
  const rows = Array.isArray(raw) ? raw : [];
  const limit = Math.min(20, Math.max(10, Math.trunc(maxRuns) || 12));
  const items = [];
  for (const row of rows) {
    const item = toRunItem(row);
    if (item) items.push(item);
  }
  items.sort((a3, b3) => (b3.started_at ?? 0) - (a3.started_at ?? 0));
  return items.slice(0, limit);
}
function sparklineValues(runs) {
  return [...runs].sort((a3, b3) => (a3.started_at ?? 0) - (b3.started_at ?? 0)).map((r6) => r6.total_tokens);
}
var CHECK_LABELS = {
  de: { disk: "Festplatte", state_db: "Datenbank", model: "Modell", gateway: "Gateway" },
  en: { disk: "Disk", state_db: "Database", model: "Model", gateway: "Gateway" }
};
function deriveReasonFromChecks(checks, lang) {
  if (!checks || typeof checks !== "object") return null;
  for (const [name, check] of Object.entries(checks)) {
    if (!check || typeof check !== "object") continue;
    const s4 = typeof check.status === "string" ? check.status : null;
    if (!s4 || s4 === "ok") continue;
    const label = CHECK_LABELS[lang][name] ?? name;
    if (typeof check.used_percent === "number") {
      return `${label} ${Math.round(check.used_percent)} %`;
    }
    if (typeof check.detail === "string" && check.detail.length > 0) {
      return `${label}: ${check.detail}`;
    }
    return `${label}: ${s4}`;
  }
  return null;
}
function deriveStatus(input) {
  const { now, lang, onlineState, staleAfterMs } = input;
  const offline = onlineState == null || onlineState === "off" || onlineState === "unavailable" || onlineState === "unknown";
  if (offline) {
    return {
      kind: "offline",
      reason: null,
      offlineSince: input.onlineLastChanged != null && Number.isFinite(input.onlineLastChanged) ? formatClock(input.onlineLastChanged, lang) : null,
      stale: false
    };
  }
  const degraded = input.healthState === "degraded" || input.readinessStatus === "degraded";
  let reason = null;
  if (degraded) {
    reason = (typeof input.reasonText === "string" && input.reasonText.length > 0 ? input.reasonText : null) ?? deriveReasonFromChecks(input.checks, lang);
  }
  const stale = input.lastUpdatedMs != null && Number.isFinite(input.lastUpdatedMs) && now - input.lastUpdatedMs > staleAfterMs;
  return { kind: degraded ? "degraded" : "online", reason, offlineSince: null, stale };
}
function summarizePlatforms(platforms) {
  const out = { connected: 0, attention: [] };
  if (!platforms || typeof platforms !== "object") return out;
  for (const [name, p3] of Object.entries(platforms)) {
    if (!p3 || typeof p3 !== "object") continue;
    const plat = p3;
    if (plat.state === "connected") out.connected += 1;
    if (plat.needs_attention === true) out.attention.push(name);
  }
  return out;
}
function pick(hass, ...candidates) {
  for (const c4 of candidates) {
    if (typeof c4 === "string" && c4.length > 0 && hass?.states && hass.states[c4]) return c4;
  }
  return null;
}
function resolveEntities(hass, config) {
  const states = hass?.states ?? {};
  const fuzzy = (predicate) => {
    for (const id of Object.keys(states)) {
      if (predicate(id)) return id;
    }
    return null;
  };
  const online = pick(hass, config.entity_online, "binary_sensor.hermes_online", "binary_sensor.hermes_agent_api_connectivity") ?? fuzzy((id) => id.startsWith("binary_sensor.") && id.includes("hermes") && /(online|connectivity)/.test(id)) ?? fuzzy((id) => id.startsWith("binary_sensor.") && id.includes("hermes"));
  const health = pick(hass, config.entity_health, "sensor.hermes_health", "sensor.hermes_agent_health", "sensor.hermes_gateway_status") ?? fuzzy((id) => id.startsWith("sensor.") && id.includes("hermes") && id.includes("health"));
  const model = pick(hass, config.entity_model, "sensor.hermes_model") ?? fuzzy((id) => id.startsWith("sensor.") && id.includes("hermes") && id.endsWith("model"));
  const map = {
    online,
    health,
    healthReason: pick(hass, config.entity_health_reason, "sensor.hermes_health_reason"),
    active: pick(hass, config.entity_active, "sensor.hermes_active", "sensor.hermes_active_threads") ?? fuzzy((id) => id.startsWith("sensor.") && id.includes("hermes") && /(active|running)/.test(id)),
    runs: pick(hass, config.entity_runs, "sensor.hermes_runs"),
    tokens: pick(hass, config.entity_tokens, "sensor.hermes_last_run_tokens"),
    lastActivity: pick(hass, config.entity_last_activity, "sensor.hermes_last_activity"),
    version: pick(hass, config.entity_version, "sensor.hermes_version"),
    model,
    jobsActive: pick(hass, config.entity_jobs_active, "sensor.hermes_jobs_active"),
    jobsPaused: pick(hass, config.entity_jobs_paused, "sensor.hermes_jobs_paused"),
    jobsFailing: pick(hass, config.entity_jobs_failing, "sensor.hermes_jobs_failing"),
    nextJob: pick(hass, config.entity_next_job, "sensor.hermes_next_job"),
    nextJobTime: pick(hass, config.entity_next_job_time, "sensor.hermes_next_job_time"),
    runNow: pick(hass, config.entity_run_now, "rest_command.hermes_job_run_now"),
    runStop: pick(hass, config.entity_run_stop, "rest_command.hermes_run_stop"),
    anyFound: false
  };
  map.anyFound = Object.entries(map).some(([k2, v2]) => k2 !== "anyFound" && v2 != null);
  return map;
}
function getState(hass, id) {
  if (!hass || !id) return null;
  return hass.states?.[id] ?? null;
}
function stateNumber(so) {
  if (!so) return null;
  const n5 = Number(so.state);
  return Number.isFinite(n5) ? n5 : null;
}
function numAttr(so, attr) {
  const v2 = so?.attributes?.[attr];
  return numOr0(v2);
}

// src/hermes-status-card.ts
function editorLang() {
  const nav = typeof document !== "undefined" ? document.documentElement.lang : "";
  return pickLang(nav || "de");
}
var HermesStatusCard = class extends i4 {
  constructor() {
    super(...arguments);
    this.config = { type: "custom:hermes-status-card" };
    this._historyOpen = false;
    this._entities = null;
  }
  /* ---------------- Config ---------------- */
  setConfig(config) {
    if (!config || typeof config !== "object") {
      throw new Error("Hermes status card: configuration must be an object");
    }
    const mode = config.mode ?? "auto";
    if (!["auto", "compact", "expanded"].includes(mode)) {
      throw new Error(`Hermes status card: invalid mode "${mode}" (auto|compact|expanded)`);
    }
    const maxRuns = config.max_runs ?? 12;
    if (typeof maxRuns !== "number" || !Number.isInteger(maxRuns) || maxRuns < 10 || maxRuns > 20) {
      throw new Error("Hermes status card: max_runs must be an integer between 10 and 20");
    }
    const stale = config.stale_after_minutes ?? 4;
    if (typeof stale !== "number" || !Number.isFinite(stale) || stale <= 0) {
      throw new Error("Hermes status card: stale_after_minutes must be a positive number");
    }
    if (config.extra_entities != null && !Array.isArray(config.extra_entities)) {
      throw new Error("Hermes status card: extra_entities must be a list of entity ids");
    }
    this.config = { ...config, mode, max_runs: maxRuns, stale_after_minutes: stale };
  }
  getCardSize() {
    return this._effectiveMode() === "compact" ? 2 : 4;
  }
  getGridOptions() {
    if (this._effectiveMode() === "compact") {
      return { columns: 6, min_columns: 4, rows: "auto", min_rows: 2 };
    }
    return { columns: 12, min_columns: 6, rows: "auto" };
  }
  static getStubConfig() {
    return {};
  }
  static getConfigForm() {
    const entity = (domain) => ({
      entity: domain ? { domain } : {}
    });
    const entityList = () => ({
      entity: { multiple: true }
    });
    const labels = {
      de: {
        entity_online: "Online-Binary-Sensor",
        entity_health: "Health-Sensor",
        entity_health_reason: "Health-Grund-Sensor",
        entity_active: "Aktivit\xE4ts-Sensor",
        entity_runs: "Runs-Sensor",
        entity_tokens: "Token-Sensor (letzter Lauf)",
        entity_last_activity: "Letzte Aktivit\xE4t",
        entity_version: "Versions-Sensor",
        entity_model: "Modell-Sensor",
        entity_jobs_active: "Aktive Jobs",
        entity_jobs_paused: "Pausierte Jobs",
        entity_jobs_failing: "Fehlerhafte Jobs",
        entity_next_job: "N\xE4chster Job (Name)",
        entity_next_job_time: "N\xE4chster Job (Zeit)",
        entity_run_now: "rest_command: Run starten",
        entity_run_stop: "rest_command: Run stoppen",
        mode: "Darstellung",
        history: "Verlauf anzeigen",
        max_runs: "Runs im Verlauf (10\u201320)",
        sparkline: "Mini-Sparkline",
        buttons: "Aktionstasten",
        stale_after_minutes: "Veraltet-nach (Minuten)",
        extra_entities: "Extra-Entities"
      },
      en: {
        entity_online: "Online binary sensor",
        entity_health: "Health sensor",
        entity_health_reason: "Health reason sensor",
        entity_active: "Activity sensor",
        entity_runs: "Runs sensor",
        entity_tokens: "Token sensor (last run)",
        entity_last_activity: "Last activity",
        entity_version: "Version sensor",
        entity_model: "Model sensor",
        entity_jobs_active: "Active jobs",
        entity_jobs_paused: "Paused jobs",
        entity_jobs_failing: "Failing jobs",
        entity_next_job: "Next job (name)",
        entity_next_job_time: "Next job (time)",
        entity_run_now: "rest_command: start run",
        entity_run_stop: "rest_command: stop run",
        mode: "Layout",
        history: "Show history",
        max_runs: "Runs in history (10\u201320)",
        sparkline: "Mini sparkline",
        buttons: "Action buttons",
        stale_after_minutes: "Stale after (minutes)",
        extra_entities: "Extra entities"
      }
    };
    return {
      schema: [
        { name: "entity_online", selector: entity("binary_sensor") },
        { name: "entity_health", selector: entity("sensor") },
        { name: "entity_health_reason", selector: entity("sensor") },
        { name: "entity_active", selector: entity("sensor") },
        { name: "entity_runs", selector: entity("sensor") },
        { name: "entity_tokens", selector: entity("sensor") },
        { name: "entity_last_activity", selector: entity("sensor") },
        { name: "entity_version", selector: entity("sensor") },
        { name: "entity_model", selector: entity("sensor") },
        { name: "entity_jobs_active", selector: entity("sensor") },
        { name: "entity_jobs_paused", selector: entity("sensor") },
        { name: "entity_jobs_failing", selector: entity("sensor") },
        { name: "entity_next_job", selector: entity("sensor") },
        { name: "entity_next_job_time", selector: entity("sensor") },
        { name: "entity_run_now", selector: entity("rest_command") },
        { name: "entity_run_stop", selector: entity("rest_command") },
        {
          name: "mode",
          selector: {
            select: {
              options: [
                { value: "auto", label: "Auto" },
                { value: "compact", label: "Compact" },
                { value: "expanded", label: "Expanded" }
              ],
              mode: "dropdown"
            }
          }
        },
        { name: "history", selector: { boolean: {} }, default: true },
        {
          name: "max_runs",
          selector: { number: { min: 10, max: 20, step: 1, mode: "box" } },
          default: 12
        },
        { name: "sparkline", selector: { boolean: {} }, default: true },
        { name: "buttons", selector: { boolean: {} }, default: false },
        {
          name: "stale_after_minutes",
          selector: { number: { min: 1, step: 1, mode: "box" } },
          default: 4
        },
        { name: "extra_entities", selector: entityList() }
      ],
      computeLabel: (schema) => {
        const lang = editorLang();
        const key = schema?.name;
        return key && labels[lang][key] ? labels[lang][key] : key ?? "";
      },
      assertConfig: (config) => {
        if (config.mode != null && !["auto", "compact", "expanded"].includes(String(config.mode))) {
          throw new Error(`Invalid mode: ${String(config.mode)}`);
        }
        const maxRuns = config.max_runs;
        if (maxRuns != null && (typeof maxRuns !== "number" || !Number.isInteger(maxRuns) || maxRuns < 10 || maxRuns > 20)) {
          throw new Error("max_runs must be an integer between 10 and 20");
        }
        if (config.extra_entities != null && !Array.isArray(config.extra_entities)) {
          throw new Error("extra_entities must be a list");
        }
      }
    };
  }
  /* ---------------- Ableitung ---------------- */
  _lang() {
    return pickLang(this.hass?.language ?? this.hass?.config?.language ?? "de");
  }
  _t(key, values) {
    return translate(this._lang(), key, values);
  }
  _width() {
    const host = this.renderRoot.host;
    return host?.offsetWidth || 0;
  }
  _effectiveMode() {
    const mode = this.config?.mode ?? "auto";
    if (mode === "compact") return "compact";
    if (mode === "expanded") return "expanded";
    const w2 = this._width();
    return w2 > 0 && w2 < 400 ? "compact" : "expanded";
  }
  _now() {
    return Date.now();
  }
  _runsRaw() {
    const ents = this._entities;
    if (!ents) return [];
    const tok = getState(this.hass, ents.tokens);
    const runsAttr = tok?.attributes?.["runs"];
    if (Array.isArray(runsAttr)) return runsAttr;
    const runsSo = getState(this.hass, ents.runs);
    const dataAttr = runsSo?.attributes?.["data"];
    if (Array.isArray(dataAttr)) return dataAttr;
    return [];
  }
  _maxLastUpdatedMs(ents) {
    let max = null;
    for (const id of Object.values(ents)) {
      if (typeof id !== "string") continue;
      const so = this.hass?.states?.[id];
      const t4 = parseTime(so?.last_updated);
      if (t4 != null && (max == null || t4 > max)) max = t4;
    }
    return max;
  }
  /* ---------------- Interaktion ---------------- */
  _moreInfo(entityId) {
    if (!entityId) return;
    this.dispatchEvent(
      new CustomEvent("hass-action", {
        detail: {
          config: { entity: entityId, tap_action: { action: "more-info" } },
          action: "tap"
        },
        bubbles: true,
        composed: true
      })
    );
  }
  _toggleHistory() {
    this._historyOpen = !this._historyOpen;
  }
  _onHistoryKeydown(event) {
    const items = Array.from(
      this.renderRoot.querySelectorAll("ul.history li")
    );
    if (items.length === 0) return;
    const idx = items.findIndex((li) => li === this.renderRoot.activeElement);
    if (event.key === "ArrowDown") {
      event.preventDefault();
      items[idx < 0 ? 0 : Math.min(items.length - 1, idx + 1)].focus();
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      if (idx <= 0) {
        this._toggleHistory();
        this.renderRoot.querySelector(".history-toggle")?.focus();
      } else {
        items[idx - 1].focus();
      }
    } else if (event.key === "Escape") {
      event.preventDefault();
      this._toggleHistory();
      this.renderRoot.querySelector(".history-toggle")?.focus();
    }
  }
  _onToggleKeydown(event) {
    if (event.key === "Escape") {
      event.preventDefault();
      if (this._historyOpen) this._toggleHistory();
      return;
    }
    if (event.key === "ArrowDown" && this._historyOpen) {
      event.preventDefault();
      this.renderRoot.querySelector("ul.history li")?.focus();
    }
  }
  async _confirm(text) {
    try {
      if (typeof window.loadCardHelpers === "function") {
        const helpers = await window.loadCardHelpers();
        if (helpers && typeof helpers["showConfirmationDialog"] === "function") {
          const dlg = helpers["showConfirmationDialog"];
          return await dlg({
            text,
            confirmText: this._t("confirm"),
            cancelText: this._t("cancel")
          });
        }
      }
    } catch {
    }
    return window.confirm(text);
  }
  async _callRestCommand(entityId) {
    if (!entityId || !this.hass?.callService) return;
    const [domain, service] = entityId.split(".");
    if (!domain || !service) return;
    try {
      await this.hass.callService(domain, service, {});
    } catch {
    }
  }
  async _runStop() {
    const ent = this._entities?.runStop;
    if (!ent) return;
    const ok = await this._confirm(this._t("run_stop_confirm"));
    if (ok) await this._callRestCommand(ent);
  }
  _runNow() {
    void this._callRestCommand(this._entities?.runNow ?? null);
  }
  /* ---------------- Entity-Name (Feature-Detection) ---------------- */
  _entityName(so) {
    const hass = this.hass;
    if (typeof hass?.formatEntityName === "function") {
      try {
        return hass.formatEntityName(so);
      } catch {
      }
    }
    const friendly = so.attributes?.["friendly_name"];
    return typeof friendly === "string" && friendly.length > 0 ? friendly : so.entity_id;
  }
  /* ---------------- Rendering ---------------- */
  willUpdate() {
    this._entities = resolveEntities(this.hass, this.config ?? {});
  }
  render() {
    const hass = this.hass;
    const config = this.config;
    if (!hass || !config) return b2``;
    const ents = this._entities ?? resolveEntities(hass, config);
    this._entities = ents;
    if (!ents.anyFound) {
      return b2`<ha-card><div class="empty">${this._t("no_entities")}</div></ha-card>`;
    }
    const lang = this._lang();
    const now = this._now();
    const mode = this._effectiveMode();
    const onlineSo = getState(hass, ents.online);
    const healthSo = getState(hass, ents.health);
    const reasonSo = getState(hass, ents.healthReason);
    const activeSo = getState(hass, ents.active);
    const versionSo = getState(hass, ents.version);
    const modelSo = getState(hass, ents.model);
    const nextJobSo = getState(hass, ents.nextJob);
    const nextJobTimeSo = getState(hass, ents.nextJobTime);
    const jobsActiveSo = getState(hass, ents.jobsActive);
    const jobsPausedSo = getState(hass, ents.jobsPaused);
    const jobsFailingSo = getState(hass, ents.jobsFailing);
    const healthAttrs = healthSo?.attributes ?? {};
    const readiness = healthAttrs["readiness"];
    const runs = buildRunList(this._runsRaw(), config.max_runs ?? 12);
    const lastRun = runs[0];
    const runningRun = runs.find((r6) => r6.running);
    const status = deriveStatus({
      now,
      lang,
      onlineState: onlineSo?.state ?? null,
      onlineLastChanged: parseTime(onlineSo?.last_changed),
      healthState: healthSo?.state ?? null,
      readinessStatus: readiness?.status ?? null,
      reasonText: typeof reasonSo?.state === "string" && reasonSo.state.length > 0 && reasonSo.state !== "unknown" ? reasonSo.state : null,
      checks: readiness?.checks ?? null,
      lastUpdatedMs: this._maxLastUpdatedMs(ents),
      staleAfterMs: (config.stale_after_minutes ?? 4) * 6e4
    });
    const activeCount = stateNumber(activeSo) ?? 0;
    const activeDelegations = numAttr(activeSo, "active_delegations") || numAttr(healthSo, "active_delegations");
    const activeApiRuns = numAttr(activeSo, "active_api_runs");
    const hasActivity = activeCount > 0 || activeDelegations > 0 || activeApiRuns > 0 || runningRun != null || healthAttrs["gateway_busy"] === true;
    const version = versionSo?.state ?? null;
    const model = modelSo?.state ?? (typeof healthAttrs["model"] === "string" ? healthAttrs["model"] : null) ?? lastRun?.model ?? null;
    const platforms = summarizePlatforms(healthAttrs["platforms"]);
    const tokensText = lastRun != null ? formatTokensCompact(lastRun.total_tokens, lang) : null;
    const nextJobName = nextJobSo && nextJobSo.state !== "unknown" && nextJobSo.state !== "unavailable" ? nextJobSo.state : null;
    const nextJobTime = parseTime(nextJobTimeSo?.state ?? null);
    const showHistory = config.history !== false;
    const showSparkline = config.sparkline !== false;
    const showButtons = config.buttons === true && (ents.runNow != null || ents.runStop != null);
    const statusLabel = status.kind === "offline" ? status.offlineSince ? this._t("offline_since", { time: status.offlineSince }) : this._t("offline") : status.kind === "degraded" ? status.reason ? this._t("degraded_reason", { reason: status.reason }) : this._t("degraded") : this._t("online");
    return b2`<ha-card>
      <div
        class="row status-line"
        role="button"
        tabindex="0"
        @click=${() => this._moreInfo(ents.online ?? ents.health)}
        @keydown=${(e5) => {
      if (e5.key === "Enter" || e5.key === " ") {
        e5.preventDefault();
        this._moreInfo(ents.online ?? ents.health);
      }
    }}
      >
        <span
          class="dot ${status.kind === "online" ? "online" : status.kind === "degraded" ? "degraded" : ""}"
          aria-hidden="true"
        ></span>
        <span class="status-text">${statusLabel}</span>
        ${version ? b2`<span class="muted small">Hermes ${version}</span>` : A}
        ${hasActivity ? b2`<span class="spinner" aria-hidden="true"></span>` : A}
      </div>

      ${status.stale ? b2`<div class="stale-note">${this._t("stale", {
      time: formatClock(this._maxLastUpdatedMs(ents) ?? now, lang)
    })}</div>` : A}

      <div class="lines">
        ${model ? b2`<div class="line">
              <span class="label">${this._t("model")}</span>
              <span class="value">${model}</span>
            </div>` : A}

        <div class="line">
          ${hasActivity ? b2`<span class="label">${this._t("running")}</span>
                <span class="value">
                  ${activeDelegations > 0 ? this._t("delegations_active", { n: activeDelegations }) : activeCount > 0 ? this._t("runs_active", { n: activeCount }) : this._t("running_generic")}
                </span>` : b2`<span class="value muted">${this._t("idle")}</span>`}
        </div>

        ${nextJobName ? b2`<div
              class="line tappable"
              role="button"
              tabindex="0"
              @click=${() => this._moreInfo(ents.nextJob)}
              @keydown=${(e5) => {
      if (e5.key === "Enter" || e5.key === " ") {
        e5.preventDefault();
        this._moreInfo(ents.nextJob);
      }
    }}
            >
              <span class="label">${this._t("next_job")}</span>
              <span class="value">
                ${nextJobName}${nextJobTime != null ? ` \xB7 ${relativeTime(nextJobTime, now, lang) ?? formatClock(nextJobTime, lang)}` : ""}
              </span>
            </div>` : b2`<div class="line">
              <span class="label muted">${this._t("next_job")}</span>
              <span class="value muted">${this._t("no_next_job")}</span>
            </div>`}
      </div>

      ${mode === "expanded" ? this._renderTiles(ents, {
      runs,
      activeDelegations,
      jobsActive: stateNumber(jobsActiveSo),
      jobsPaused: stateNumber(jobsPausedSo),
      jobsFailing: stateNumber(jobsFailingSo),
      platforms,
      degradedReason: status.kind === "degraded" ? status.reason : null
    }) : A}

      ${this._renderExtraEntities(config.extra_entities)}

      ${lastRun || tokensText ? b2`<div class="lines" style="margin-top: var(--ha-space-2, 8px)">
            <div class="row">
              <span
                class="tappable"
                role="button"
                tabindex="0"
                @click=${() => this._moreInfo(ents.tokens ?? ents.runs)}
                @keydown=${(e5) => {
      if (e5.key === "Enter" || e5.key === " ") {
        e5.preventDefault();
        this._moreInfo(ents.tokens ?? ents.runs);
      }
    }}
              >
                ${this._t("last")} ${lastRun?.title ?? this._t("untitled")}${tokensText ? b2` · ${tokensText} ${this._t("tokens")}` : A}
              </span>
              ${showHistory && runs.length > 0 ? b2`<button
                    type="button"
                    class="history-toggle"
                    aria-expanded=${this._historyOpen ? "true" : "false"}
                    aria-label=${this._historyOpen ? this._t("history_close") : this._t("history_open")}
                    @click=${this._toggleHistory}
                    @keydown=${this._onToggleKeydown}
                  >
                    ${this._historyOpen ? "\u25B4" : "\u25BE"}
                  </button>` : A}
            </div>
            ${showSparkline && runs.length > 1 ? this._renderSparkline(runs) : A}
            ${showHistory && this._historyOpen && runs.length > 0 ? this._renderHistory(runs, now, lang) : A}
          </div>` : A}

      ${showButtons ? b2`<div class="buttons">
            ${ents.runNow ? b2`<button type="button" class="action" @click=${this._runNow}>
                  ${this._t("run_now")}
                </button>` : A}
            ${ents.runStop ? b2`<button type="button" class="action" @click=${this._runStop}>
                  ${this._t("run_stop")}
                </button>` : A}
          </div>` : A}
    </ha-card>`;
  }
  _renderTiles(ents, data) {
    const lang = this._lang();
    const now = /* @__PURE__ */ new Date();
    const todayRuns = data.runs.filter((r6) => {
      if (r6.started_at == null) return false;
      const d3 = new Date(r6.started_at);
      return d3.getFullYear() === now.getFullYear() && d3.getMonth() === now.getMonth() && d3.getDate() === now.getDate();
    }).length;
    const warn = data.degradedReason != null || data.platforms.attention.length > 0 || (data.jobsFailing ?? 0) > 0;
    return b2`<div class="tiles">
      <div class="tile" @click=${() => this._moreInfo(ents.runs ?? ents.tokens)}>
        <div class="tile-label">${this._t("tile_runs")}</div>
        <div class="tile-value">${formatNumber(todayRuns, lang)} ${this._t("today")}</div>
      </div>
      <div class="tile" @click=${() => this._moreInfo(ents.active)}>
        <div class="tile-label">${this._t("tile_delegations")}</div>
        <div class="tile-value">${formatNumber(data.activeDelegations, lang)}</div>
      </div>
      ${ents.jobsActive ? b2`<div class="tile" @click=${() => this._moreInfo(ents.jobsActive)}>
            <div class="tile-label">${this._t("tile_jobs")}</div>
            <div class="tile-value">
              ${data.jobsActive != null ? formatNumber(data.jobsActive, lang) : "\u2014"}
              ${data.jobsPaused ? b2`<span class="muted small">
                    (${this._t("paused_count", { n: data.jobsPaused })})</span>` : A}
            </div>
          </div>` : A}
      ${ents.health ? b2`<div class="tile" @click=${() => this._moreInfo(ents.health)}>
            <div class="tile-label">${this._t("tile_platforms")}</div>
            <div class="tile-value">
              ${this._t("connected_count", { n: formatNumber(data.platforms.connected, lang) })}
            </div>
          </div>` : A}
      ${warn ? b2`<div class="tile warn">
            <div class="tile-label">⚠ ${this._t("attention")}</div>
            <div class="tile-value small">
              ${data.degradedReason ?? (data.jobsFailing ? this._t("failing_count", { n: data.jobsFailing }) : data.platforms.attention.join(", "))}
            </div>
          </div>` : A}
    </div>`;
  }
  _renderExtraEntities(ids) {
    const hass = this.hass;
    if (!ids || ids.length === 0 || !hass) return A;
    const chips = [];
    for (const id of ids) {
      const so = hass.states?.[id];
      if (!so) continue;
      const unit = typeof so.attributes?.["unit_of_measurement"] === "string" ? ` ${so.attributes["unit_of_measurement"]}` : "";
      chips.push(b2`<span class="chip" @click=${() => this._moreInfo(id)}>
        ${this._entityName(so)}: ${so.state}${unit}
      </span>`);
    }
    return chips.length > 0 ? b2`<div class="extra-row">${chips}</div>` : A;
  }
  _renderSparkline(runs) {
    const values = sparklineValues(runs);
    const max = Math.max(...values, 1);
    const w2 = 100;
    const h3 = 24;
    const pts = values.map((v2, i5) => {
      const x2 = values.length > 1 ? i5 / (values.length - 1) * w2 : w2 / 2;
      const y3 = h3 - v2 / max * (h3 - 2) - 1;
      return `${x2.toFixed(1)},${y3.toFixed(1)}`;
    }).join(" ");
    return b2`<svg
      class="sparkline"
      viewBox="0 0 ${w2} ${h3}"
      preserveAspectRatio="none"
      role="img"
      aria-label="Token-Verlauf"
    >
      <polyline points=${pts}></polyline>
    </svg>`;
  }
  _renderHistory(runs, now, lang) {
    const items = runs.map((r6) => {
      const time = relativeTime(r6.started_at, now, lang) ?? "";
      const source = r6.source ? this._t(`source_${r6.source}`) : "";
      const tokens = formatTokensCompact(r6.total_tokens, lang);
      return b2`<li tabindex="0">
        <span class="h-title">${r6.title ?? this._t("untitled")}</span>
        <span class="h-meta">${time}${source ? ` \xB7 ${source}` : ""} · ${tokens} ${this._t("tokens")}</span>
      </li>`;
    });
    return b2`<ul class="history" @keydown=${this._onHistoryKeydown}>${items}</ul>`;
  }
};
HermesStatusCard.styles = i`
    /* Theme-Variablen mit Fallbacks; eigene Overrides nur als --hermes-card-*
       (siehe Datei-Header-Kommentar). Keine festen Farben/Radien/Schriften. */
    :host {
      --hermes-card-status-online: var(--success-color, #43a047);
      --hermes-card-status-degraded: var(--warning-color, #ffa600);
      --hermes-card-status-offline: var(--disabled-color, #bdbdbd);
      display: block;
    }

    ha-card {
      padding: var(--ha-space-4, 16px);
      color: var(--primary-text-color, #212121);
      font-family: var(--ha-font-family-body, inherit);
      box-sizing: border-box;
    }

    .row {
      display: flex;
      align-items: center;
      gap: var(--ha-space-2, 8px);
      flex-wrap: wrap;
    }

    .status-line {
      cursor: pointer;
    }

    .dot {
      width: 10px;
      height: 10px;
      border-radius: 50%;
      flex: 0 0 auto;
      background: var(--hermes-card-status-offline);
    }
    .dot.online {
      background: var(--hermes-card-status-online);
    }
    .dot.degraded {
      background: var(--hermes-card-status-degraded);
    }

    .status-text {
      font-weight: 500;
    }
    .muted {
      color: var(--secondary-text-color, #727272);
    }
    .small {
      font-size: 0.85em;
    }

    .spinner {
      display: inline-block;
      width: 12px;
      height: 12px;
      border-radius: 50%;
      border: 2px solid var(--divider-color, rgba(0, 0, 0, 0.12));
      border-top-color: var(--primary-color, #03a9f4);
      animation: hermes-spin 1.2s linear infinite;
      flex: 0 0 auto;
    }
    @keyframes hermes-spin {
      to {
        transform: rotate(360deg);
      }
    }

    .stale-note {
      color: var(--hermes-card-stale, var(--secondary-text-color, #727272));
      font-size: 0.8em;
      margin-top: var(--ha-space-1, 4px);
    }

    .lines {
      margin-top: var(--ha-space-2, 8px);
      display: grid;
      gap: var(--ha-space-1, 4px);
    }
    .line {
      display: flex;
      gap: var(--ha-space-2, 8px);
      align-items: baseline;
      min-width: 0;
    }
    .line .label {
      color: var(--secondary-text-color, #727272);
      flex: 0 0 auto;
    }
    .line .value {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .tappable {
      cursor: pointer;
    }

    .tiles {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(110px, 1fr));
      gap: var(--ha-space-2, 8px);
      margin-top: var(--ha-space-3, 12px);
    }
    .tile {
      border: 1px solid var(--divider-color, rgba(0, 0, 0, 0.12));
      border-radius: var(--ha-border-radius-md, 8px);
      padding: var(--ha-space-2, 8px);
      min-width: 0;
    }
    .tile .tile-label {
      color: var(--secondary-text-color, #727272);
      font-size: 0.75em;
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }
    .tile .tile-value {
      font-size: 1.1em;
      font-weight: 500;
    }
    .tile.warn {
      border-color: var(--warning-color, #ffa600);
    }

    .extra-row {
      display: flex;
      gap: var(--ha-space-2, 8px);
      flex-wrap: wrap;
      margin-top: var(--ha-space-2, 8px);
    }
    .chip {
      border: 1px solid var(--divider-color, rgba(0, 0, 0, 0.12));
      border-radius: var(--ha-border-radius-sm, 4px);
      padding: 2px var(--ha-space-2, 8px);
      font-size: 0.85em;
    }

    .history-toggle {
      background: none;
      border: none;
      color: var(--primary-color, #03a9f4);
      cursor: pointer;
      padding: 2px 6px;
      font: inherit;
      border-radius: var(--ha-border-radius-sm, 4px);
    }
    .history-toggle:focus-visible {
      outline: 2px solid var(--primary-color, #03a9f4);
      outline-offset: 2px;
    }

    .sparkline {
      display: block;
      margin-top: var(--ha-space-2, 8px);
      width: 100%;
      height: 24px;
    }
    .sparkline polyline {
      fill: none;
      stroke: var(--primary-color, #03a9f4);
      stroke-width: 1.5;
    }

    ul.history {
      list-style: none;
      margin: var(--ha-space-2, 8px) 0 0;
      padding: 0;
      border-top: 1px solid var(--divider-color, rgba(0, 0, 0, 0.12));
      max-height: 260px;
      overflow-y: auto;
    }
    ul.history li {
      display: flex;
      gap: var(--ha-space-2, 8px);
      align-items: baseline;
      padding: var(--ha-space-1, 4px) var(--ha-space-2, 8px);
      border-bottom: 1px solid var(--divider-color, rgba(0, 0, 0, 0.12));
      font-size: 0.9em;
      min-width: 0;
    }
    ul.history li:focus-visible {
      outline: 2px solid var(--primary-color, #03a9f4);
      outline-offset: -2px;
    }
    ul.history .h-title {
      flex: 1 1 auto;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    ul.history .h-meta {
      color: var(--secondary-text-color, #727272);
      flex: 0 0 auto;
      white-space: nowrap;
    }

    .buttons {
      display: flex;
      gap: var(--ha-space-2, 8px);
      margin-top: var(--ha-space-3, 12px);
      flex-wrap: wrap;
    }
    button.action {
      font: inherit;
      color: var(--primary-text-color, #212121);
      background: transparent;
      border: 1px solid var(--divider-color, rgba(0, 0, 0, 0.12));
      border-radius: var(--ha-border-radius-md, 8px);
      padding: var(--ha-space-1, 4px) var(--ha-space-3, 12px);
      cursor: pointer;
    }
    button.action:hover {
      border-color: var(--primary-color, #03a9f4);
    }
    button.action:focus-visible {
      outline: 2px solid var(--primary-color, #03a9f4);
      outline-offset: 2px;
    }

    .empty {
      color: var(--secondary-text-color, #727272);
    }
  `;
__decorateClass([
  n4({ attribute: false })
], HermesStatusCard.prototype, "hass", 2);
__decorateClass([
  n4({ attribute: false })
], HermesStatusCard.prototype, "config", 2);
__decorateClass([
  r5()
], HermesStatusCard.prototype, "_historyOpen", 2);
HermesStatusCard = __decorateClass([
  t3("hermes-status-card")
], HermesStatusCard);
window.customCards = window.customCards || [];
window.customCards.push({
  type: "hermes-status-card",
  name: "Hermes status",
  description: "Status eines selbst gehosteten Hermes Agent: online/degraded/offline, aktueller Run, n\xE4chster Cron-Job, Token-Verbrauch und Verlauf. Liest nur HA-Entities.",
  preview: true,
  documentationURL: "https://github.com/strhwste/ha-hermes-card",
  // Nur für Entities mit 'hermes' in der ID + passender Domain vorschlagen.
  // Defensive try/catch: eine werfende Implementierung killt sonst die
  // komplette Community-Sektion im Card-Picker.
  getEntitySuggestion: (hass, entityId) => {
    try {
      if (typeof entityId !== "string" || !entityId.includes("hermes")) return null;
      const domain = entityId.split(".")[0];
      const states = hass?.states;
      if (!states || !states[entityId]) return null;
      if (domain !== "binary_sensor" && domain !== "sensor" && domain !== "rest_command") {
        return null;
      }
      if (!entityId.includes("hermes")) return null;
      return {
        config: { type: "custom:hermes-status-card" },
        label: `Hermes status (${entityId})`
      };
    } catch {
      return null;
    }
  }
});
export {
  HermesStatusCard
};
