import {readFile} from 'node:fs/promises';
import {resolve,dirname} from 'node:path';
import {context,root} from './step123_interactive_fixture.mjs';
import {Surface} from './step126_controls_fixture.mjs';
import {transport} from './step123_gpu_transport_fixture.mjs';
import {instrumentFullTransport} from './step125_full_scene_fixture.mjs';
import {installPngDom} from './step123_normal_output_fixture.mjs';

export async function htmlFixture(fragment,initialSettings={}) {
  const htmlPath = resolve(root, '../4dgs_gpu_viewer.html');
  const html = await readFile(htmlPath, 'utf8');
  // The pre-F banded regressions exercise the historical module directly.
  // The current F route has its own worker-aware fixture.
  const [,entry] = html.match(/import \{start\} from '([^']+)'/);
  const router=resolve(dirname(htmlPath),entry);
  const routing=await readFile(router,'utf8');
  const [,legacy]=routing.match(/if\(!mode\)return import\('([^']+)'\)/);
  const source=resolve(dirname(router),legacy);
  const url = new URL('http://cpu.invalid/demo/4dgs_gpu_viewer.html?adoptedProfile=adopted-b-continuous');
  url.hash = fragment;

  const t = transport({references:1});
  instrumentFullTransport(t);
  const downloads = [];
  installPngDom(t.hooks, downloads);
  const pngElement = context.document.createElement;
  const nodes = new Map();
  class Element extends Surface {
    constructor(tagName) {
      super();
      this.tagName = tagName.toUpperCase();
      this.value = '';
      this.textContent = '';
      this.children = [];
    }
    appendChild(node) {
      node.parentElement = this;
      this.children.push(node);
      if (node.id) nodes.set(node.id,node);
      return node;
    }
    replaceChildren(...nodes) { this.children = []; nodes.forEach(node=>this.appendChild(node)); }
    insertBefore(node) { return this.appendChild(node); }
  }
  const body = new Element('body');
  for (const [,tag,attributes] of html.matchAll(/<(\w+)\b([^<>]*\bid="[^"]+"[^<>]*)>/g)) {
    const el = new Element(tag);
    for (const [,key,value] of attributes.matchAll(/([\w-]+)="([^"]*)"/g)) el[key] = value;
    el.checked = /\bchecked\b/.test(attributes);
    body.appendChild(el);
  }
  const canvas = nodes.get('glCanvas');
  canvas.getContext = t.canvas.getContext;
  const document = Object.assign(context.document, {
    body, location:url, baseURI:url.href,
    createElement:tag=>['a','canvas'].includes(tag)?pngElement(tag):new Element(tag),
    createTextNode:text=>({textContent:text}), getElementById:id=>nodes.get(id)??null,
    addEventListener(){}, removeEventListener(){}
  });
  canvas.ownerDocument = document;
  Object.assign(context.window, {location:url, innerWidth:1280, innerHeight:720,devicePixelRatio:1,addEventListener(){}});
  const settings = new Map(Object.entries(initialSettings));
  context.window.localStorage = context.localStorage = {
    getItem:key=>settings.get(key)??null, setItem:(key,v)=>settings.set(key,v)
  };
  context.location = url;
  // The passive quiescence poll has an unlimited lifetime in the page.
  context.setTimeout = (fn,ms,...args)=>fn.name==='observeFinalCanvasPresentationQuiescencePassively'
    ? 0 : setTimeout(fn,ms,...args);
  return {document,canvas,source,nodes,t,downloads};
}
