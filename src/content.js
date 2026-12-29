import { mount } from './preview.js'

if (!/(^|\.)kingjames\.ru\.?$/i.test(location.hostname)) {
  const runtime = (globalThis.browser ?? chrome).runtime
  mount(ref => runtime.sendMessage({ type: 'passage', ...ref }))
}
