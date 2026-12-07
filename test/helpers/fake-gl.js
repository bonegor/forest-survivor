// A WebGL2 context that records what it is asked, for the horde's GPU batch (engine/glbatch.js)
// in Node, where there is none: constants are their own names, every call is logged with the
// blend, depth and uniforms in force. proto: what it is an instance of; params: what getParameter
// answers, by the constant's name. `fns` is the table of calls it answers, for a test to swap one.
export function fakeGL(proto = Object.prototype, params = {}) {
  const log = [], state = { blend: null, depthFunc: null, depthMask: null, depthTest: false, uniforms: {} };
  const uploads = [];
  let id = 0;
  const fns = {
    getParameter: (p) => params[p],
    createTexture: () => ({ tex: ++id }),
    createShader: () => ({}),
    createProgram: () => ({}),
    createBuffer: () => ({}),
    createVertexArray: () => ({}),
    getShaderParameter: () => true,
    getProgramParameter: () => true,
    getUniformLocation: (p, name) => name,
    getExtension: () => null,
    uniform1i: (loc, v) => (state.uniforms[loc] = v),
    blendFunc: (a, b) => (state.blend = `${a},${b}`),
    depthFunc: (f) => (state.depthFunc = f),
    depthMask: (m) => (state.depthMask = m),
    enable: (x) => x === 'DEPTH_TEST' && (state.depthTest = true),
    disable: (x) => x === 'DEPTH_TEST' && (state.depthTest = false),
    texSubImage2D: (...a) => uploads.push(a),
    clear: (bits) => log.push({ call: 'clear', bits, depthMask: state.depthMask }),
    drawArraysInstanced: (mode, first, count, n) => log.push({ call: 'draw', n, blend: state.blend, phase: state.uniforms.phase, mask: state.uniforms.maskPass, depth: state.depthTest ? state.depthFunc : null }),
  };
  const gl = new Proxy(Object.create(proto), { get: (t, k) => (typeof k === 'string' && /^[A-Z0-9_]+$/.test(k) ? k : fns[k] || (() => {})) });
  return { gl, log, uploads, fns };
}
