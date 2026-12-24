import { ImageResponse } from "next/og";
export const dynamic = "force-static";
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512"><rect width="512" height="512" fill="#000"/><g fill="none" stroke="#fff" stroke-width="48" stroke-linecap="round"><path d="M176 144V368M336 144V368M176 256H336"/><path d="M104 208V304M408 208V304"/></g></svg>`;
export function GET() {
  return new ImageResponse(<img width={512} height={512} src={`data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`} />, { width: 512, height: 512 });
}
