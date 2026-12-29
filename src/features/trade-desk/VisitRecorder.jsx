'use client';
import { useEffect } from 'react';
import { rememberVisit } from './visit';

/** Where the visit came from, on a page without the Trade Desk: the desk's host records it on every other page. */
export function VisitRecorder() {
  useEffect(rememberVisit, []);
  return null;
}
