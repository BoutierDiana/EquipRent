import * as SecureStore from 'expo-secure-store';

export const MODO_DISPOSITIVO = process.env.EXPO_PUBLIC_ACCESO_DISPOSITIVO === '1';
const CLAVE = 'equiprent_instalacion_v1';

export type RespuestaDispositivo = {
    accessToken: string;
    expiresIn: number;
    dispositivoId: string;
    claveInstalacion: string | null;
};
type AbrirSesion = (clave: string | null) => Promise<RespuestaDispositivo>;
type Sesion = { token: string; id: string; vence: number };

let sesion: Sesion | null = null;
let pendiente: Promise<string> | null = null;
const suscriptores = new Set<() => void>();

export function observarDispositivo(avisar: () => void) {
    suscriptores.add(avisar);
    return () => { suscriptores.delete(avisar); };
}

export const sesionActual = () => sesion;

async function renovar(abrir: AbrirSesion) {
    const clave = await SecureStore.getItemAsync(CLAVE);
    const datos = await abrir(clave);
    if (!datos.accessToken || !datos.dispositivoId || datos.expiresIn <= 0) {
        throw new Error('No se pudo conectar este teléfono con EquipRent.');
    }
    if (!clave) {
        if (!datos.claveInstalacion) throw new Error('No se pudo registrar este teléfono.');
        await SecureStore.setItemAsync(CLAVE, datos.claveInstalacion);
    }
    sesion = { token: datos.accessToken, id: datos.dispositivoId, vence: Date.now() + datos.expiresIn * 1000 };
    suscriptores.forEach(avisar => avisar());
    return sesion.token;
}

/** Una sola renovación aunque varias pantallas carguen a la vez. La clave nunca sale del flujo de sesión. */
export function tokenDispositivo(abrir: AbrirSesion, rechazado?: string): Promise<string> {
    if (sesion && sesion.token !== rechazado && Date.now() + 15_000 < sesion.vence) {
        return Promise.resolve(sesion.token);
    }
    if (!pendiente) pendiente = renovar(abrir).finally(() => { pendiente = null; });
    return pendiente;
}
