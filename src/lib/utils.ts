/**
 * @file utils.ts
 * @module core
 * @tags @tag:core:module @tag:flow:core @tag:data:core
 * @summary Módulo core (utils.ts)
 */

import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
