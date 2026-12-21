import cv from '@techstark/opencv-js';
import { expect, test } from 'bun:test';
import sharp from 'sharp';

test('provides the local recognition engines required by zora-designer', () => {
  expect(typeof sharp).toBe('function');
  expect(cv).toBeDefined();
});
