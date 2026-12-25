declare module "*.gz" {
  const bytes: Uint8Array<ArrayBuffer>;
  export default bytes;
}
declare module "*.webp" {
  const url: string;
  export default url;
}
declare const __VERSION__: string;
declare const __DEMO__: boolean;
