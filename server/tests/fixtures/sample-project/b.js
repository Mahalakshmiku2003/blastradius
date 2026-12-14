import express from 'express';
import { valueD } from './d';

export function runB() {
  return `${typeof express}-${valueD()}`;
}
