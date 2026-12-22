// Standalone exports include the same maps and image files as the hosted edition.
const block=globalThis.document?.getElementById('packed-files');
const packed=block?JSON.parse(block.textContent):null;
export function assetUrl(path){
  return packed?.images[path]??path;
}
export async function loadWorld(path){
  if(packed)return structuredClone(packed.maps[path]);
  const response=await fetch(new URL(path,document.baseURI));
  if(!response.ok)throw Error('マップを読み込めません。'+response.status);
  return response.json();
}
