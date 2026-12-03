import { describe, expect, it } from 'vitest';
import { hashForTab, tabFromHash, TABS } from './tabs';

describe('pestañas del móvil', () => {
  it('ida y vuelta entre pestaña y dirección', () => {
    for (const tab of TABS) expect(tabFromHash(hashForTab(tab))).toBe(tab);
  });
  it('Impresión no deja nada en la dirección', () => {
    expect(hashForTab('print')).toBe('');
    expect(hashForTab('files')).toBe('#archivos');
  });
  it('una dirección desconocida abre Impresión', () => {
    expect(tabFromHash('#otra')).toBe('print');
    expect(tabFromHash('')).toBe('print');
  });
});
