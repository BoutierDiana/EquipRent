import { beforeEach, describe, it, expect, vi } from 'vitest';

const almacen = vi.hoisted(() => new Map<string, string>());
vi.mock('expo-secure-store', () => ({
    getItemAsync: async (k: string) => almacen.get(k) ?? null,
    setItemAsync: async (k: string, v: string) => { almacen.set(k, v); },
}));

describe('acceso directo por instalación', () => {
    beforeEach(() => { almacen.clear(); vi.resetModules(); });

    it('comparte la primera sesión, conserva la identidad al reabrir y renueva un token rechazado', async () => {
        const abrir = vi.fn(async (clave: string | null) => ({
            accessToken: clave ? 'renovado' : 'inicial', expiresIn: 1800,
            dispositivoId: 'instalacion', claveInstalacion: clave ? null : 'privada',
        }));
        let modulo = await import('../src/security/sesionDispositivo');
        expect(await Promise.all([modulo.tokenDispositivo(abrir), modulo.tokenDispositivo(abrir)]))
            .toEqual(['inicial', 'inicial']);
        expect(abrir).toHaveBeenCalledTimes(1);
        expect(await modulo.tokenDispositivo(abrir, 'inicial')).toBe('renovado');
        vi.resetModules();
        modulo = await import('../src/security/sesionDispositivo');
        expect(await modulo.tokenDispositivo(abrir)).toBe('renovado');
        expect(abrir.mock.calls).toEqual([[null], ['privada'], ['privada']]);
    });

    it('permite reintentar después de un error de conexión', async () => {
        const { tokenDispositivo } = await import('../src/security/sesionDispositivo');
        const abrir = vi.fn().mockRejectedValueOnce(new Error('Sin red')).mockResolvedValueOnce({
            accessToken: 'conectado', expiresIn: 1800, dispositivoId: 'instalacion', claveInstalacion: 'privada',
        });
        await expect(tokenDispositivo(abrir)).rejects.toThrow('Sin red');
        await expect(tokenDispositivo(abrir)).resolves.toBe('conectado');
    });
});
