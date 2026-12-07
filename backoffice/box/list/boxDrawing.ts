/*
 * Copyright (c) 2025. Selldone® Business OS™
 *
 * Author: M.Pajuhaan
 * Web: https://selldone.com
 * ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
 *
 * All rights reserved. In the weave of time, where traditions and innovations intermingle, this content was crafted.
 * From the essence of thought, through the corridors of creativity, each word, and sentiment has been molded.
 * Not just to exist, but to inspire. Like an artist's stroke or a sculptor's chisel, every nuance is deliberate.
 * Our journey is not just about reaching a destination, but about creating a masterpiece.
 * Tread carefully, for you're treading on dreams.
 */

/**
 * Isometric package drawings for the Packages list.
 * Width runs to the left, length to the right and height up, as UCube draws a box.
 */
export type BoxSize = { width: any; length: any; height: any };

type Point = [number, number];

export type BoxShape = {
  left: string;
  right: string;
  top: string;
  width: number;
  height: number;
  /** Front-bottom corner, the width and length ends, and the top of the length edge. */
  corners: {
    front: Point;
    widthEnd: Point;
    lengthEnd: Point;
    lengthTop: Point;
  };
};

const COS30 = 0.866;
const SIN30 = 0.5;

function size(box: BoxSize) {
  return {
    w: Number(box?.width) || 0,
    l: Number(box?.length) || 0,
    h: Number(box?.height) || 0,
  };
}

/** True when the package has three positive sides and can be drawn. */
export function hasBoxSize(box: BoxSize): boolean {
  const { w, l, h } = size(box);
  return w > 0 && l > 0 && h > 0;
}

export function boxVolume(box: BoxSize): number {
  const { w, l, h } = size(box);
  return w * l * h;
}

/** Order-free sides, so 20 × 30 × 10 and 30 × 10 × 20 count as the same size. */
export function sameBoxSize(a: BoxSize, b: BoxSize): boolean {
  const sides = (box: BoxSize) =>
    Object.values(size(box))
      .map((n) => n.toFixed(3))
      .sort()
      .join();
  return sides(a) === sides(b);
}

/** One scale that fits every package into maxWidth × maxHeight pixels. */
export function boxScale(
  boxes: BoxSize[],
  maxHeight: number,
  maxWidth: number,
): number {
  const scales = boxes.filter(hasBoxSize).map((box) => {
    const { w, l, h } = size(box);
    return Math.min(
      maxHeight / ((w + l) * SIN30 + h),
      maxWidth / ((w + l) * COS30),
    );
  });
  return scales.length ? Math.min(...scales) : 0;
}

export function boxShape(box: BoxSize, scale: number, pad = 1): BoxShape {
  const { w, l, h } = size(box);
  const kx = COS30 * scale;
  const ky = SIN30 * scale;
  const front: Point = [pad + w * kx, pad + (w + l) * ky + h * scale];
  const widthEnd: Point = [front[0] - w * kx, front[1] - w * ky];
  const lengthEnd: Point = [front[0] + l * kx, front[1] - l * ky];
  const lift = (p: Point): Point => [p[0], p[1] - h * scale];
  const back: Point = [
    front[0] - w * kx + l * kx,
    front[1] - (w + l) * ky - h * scale,
  ];
  const points = (list: Point[]) =>
    list.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

  return {
    left: points([front, widthEnd, lift(widthEnd), lift(front)]),
    right: points([front, lengthEnd, lift(lengthEnd), lift(front)]),
    top: points([lift(front), lift(widthEnd), back, lift(lengthEnd)]),
    width: Math.ceil((w + l) * kx + pad * 2),
    height: Math.ceil((w + l) * ky + h * scale + pad * 2),
    corners: { front, widthEnd, lengthEnd, lengthTop: lift(lengthEnd) },
  };
}
