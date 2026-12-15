// Authored, deterministic fixtures only. A mock response is never a real model patch.
export const tasks = Object.freeze({
  arithmetic: {language:'JavaScript', category:'bug fix', files: {
    'add': {before:'(a,b) => a-b', after:'(a,b) => a+b'},
    'clamp': {before:'(n,min,max) => Math.min(min,Math.max(max,n))', after:'(n,min,max) => Math.max(min,Math.min(max,n))'}
  }},
  strings: {language:'JavaScript', category:'multi-file', files: {
    'normalize': {before:'s => s.toUpperCase()', after:'s => s.trim().toLowerCase()'},
    'words': {before:'s => s.split(" ")', after:'s => s.trim() ? s.trim().split(/\\s+/) : []'}
  }},
  arrays: {language:'JavaScript',category:'regression', files: {
    'unique': {before:'a => a', after:'a => [...new Set(a)]'},
    'sum': {before:'a => a.reduce((x,y)=>x-y,0)', after:'a => a.reduce((x,y)=>x+y,0)'}
  }}
});
