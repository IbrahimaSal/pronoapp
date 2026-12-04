// TU, TDD (US-100) : adresse de retour après connexion, protection contre la redirection ouverte.

import { describe, expect, it } from 'vitest';
import { safeReturnPath } from './return-path';

describe('safeReturnPath', () => {
  it('garde un chemin interne simple', () => {
    expect(safeReturnPath('/accueil')).toBe('/accueil');
  });

  it('garde la requête et le fragment d\'un chemin interne', () => {
    expect(safeReturnPath('/ligues/abc?onglet=classement#haut')).toBe('/ligues/abc?onglet=classement#haut');
  });

  it('renvoie /accueil quand le paramètre est absent ou vide', () => {
    expect(safeReturnPath(undefined)).toBe('/accueil');
    expect(safeReturnPath(null)).toBe('/accueil');
    expect(safeReturnPath('')).toBe('/accueil');
  });

  it('renvoie /accueil pour une adresse absolue externe (https://exemple.com)', () => {
    expect(safeReturnPath('https://exemple.com')).toBe('/accueil');
    expect(safeReturnPath('accueil')).toBe('/accueil');
  });

  it('renvoie /accueil pour une adresse relative au protocole (//exemple.com)', () => {
    expect(safeReturnPath('//exemple.com')).toBe('/accueil');
  });

  it('renvoie /accueil pour une barre oblique inverse détournée (/\\exemple.com)', () => {
    expect(safeReturnPath('/\\exemple.com')).toBe('/accueil');
    expect(safeReturnPath('/\t/exemple.com')).toBe('/accueil');
  });

  it('renvoie /accueil quand la normalisation des points produit //exemple.com', () => {
    for (const value of ['/.//exemple.com', '/a/..//exemple.com', '/%2e//exemple.com', '/%2E%2E//exemple.com/x?y#z']) {
      expect(safeReturnPath(value)).toBe('/accueil');
    }
  });

  it('renvoie /accueil pour un schéma javascript:', () => {
    expect(safeReturnPath('javascript:alert(1)')).toBe('/accueil');
  });

  it('renvoie /accueil pour un retour vers /connexion (évite la boucle)', () => {
    expect(safeReturnPath('/connexion?retour=%2Faccueil')).toBe('/accueil');
  });
});
