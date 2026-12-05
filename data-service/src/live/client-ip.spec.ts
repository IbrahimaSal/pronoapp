// TU (BUG-031) : adresse d'un client du direct derrière Caddy, pour la limite de connexions par adresse.
import { clientIp } from './client-ip';

const handshake = (address: string, forwarded?: string | string[]) => ({
  address,
  headers: forwarded === undefined ? {} : { 'x-forwarded-for': forwarded },
});

describe('clientIp', () => {
  it('lit X-Forwarded-For quand la connexion vient du proxy (réseau Docker)', () => {
    expect(clientIp(handshake('::ffff:172.18.0.4', '203.0.113.7'))).toBe('203.0.113.7');
    expect(clientIp(handshake('172.18.0.4', '203.0.113.7, 10.0.0.1'))).toBe('203.0.113.7');
    expect(clientIp(handshake('10.1.2.3', ['198.51.100.2']))).toBe('198.51.100.2');
  });

  it('accepte les adresses locales comme proxy', () => {
    expect(clientIp(handshake('127.0.0.1', '203.0.113.7'))).toBe('203.0.113.7');
    expect(clientIp(handshake('::1', '203.0.113.7'))).toBe('203.0.113.7');
    expect(clientIp(handshake('::ffff:192.168.1.5', '203.0.113.7'))).toBe('203.0.113.7');
  });

  it('ne croit pas un X-Forwarded-For envoyé par une adresse publique', () => {
    expect(clientIp(handshake('198.51.100.9', '1.2.3.4'))).toBe('198.51.100.9');
  });

  it('garde l\'adresse distante sans en-tête ou avec un en-tête vide', () => {
    expect(clientIp(handshake('::ffff:172.18.0.4'))).toBe('::ffff:172.18.0.4');
    expect(clientIp(handshake('172.18.0.4', ' '))).toBe('172.18.0.4');
  });
});
