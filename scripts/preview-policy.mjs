export const sandbox = "sandbox allow-scripts; form-action 'none'; object-src 'none'";

// Two shaders still refer to old extensions. Use the site's texture manifest.
const texturePaths = new Map([
  ['/assets/images/lab.gif', '/assets/images/lab.jpg'],
  ['/assets/images/pbr/damaged_road_normal.jpg', '/assets/images/pbr/damaged_road_normal.png'],
]);

export function activeTheoryPath(pathname) {
  const file = texturePaths.get(pathname) ?? pathname;
  if (/^\/assets\/(?:[\w-]+\/)*[\w.-]+\.(?:vs|js|wasm|json|bin|woff2|png|jpg|ktx2|mp4)$/.test(file))
    return file;
}
