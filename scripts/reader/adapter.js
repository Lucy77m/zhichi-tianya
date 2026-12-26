// 单文件版只需展示组件的最小接口。剧情和场景由构建时校对过的 WebGAL 路径给出。
import { h } from 'preact';
import { useEffect, useState, useRef } from 'preact/hooks';

export const readingUI = {
  react: { createElement: h, useEffect, useState, useRef },
  useScreenParts: screen => ({ rootProps: { className: 'webgal-screen', 'data-screen': screen } }),
  renderRichText: value => value,
  resolveScreenAssetUrl: url => url,
};
